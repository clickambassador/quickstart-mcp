// Every config in configs/ is checked: it parses, it names the right endpoint or package, it holds no real token, and
// each stdio config is started exactly as written (against the mock API) to see which tools its flags leave.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { startMock } from "../mock/server.mjs";

const root = new URL("..", import.meta.url).pathname;
const spec = JSON.parse(readFileSync(join(root, "openapi/openapi.json"), "utf8"));
const flagsOf = Object.fromEntries(
  Object.values(spec.paths).flatMap((item) => Object.values(item).map((o) => [o.operationId.replaceAll(".", "_"), { ...o["x-ca-flags"], audience: o["x-ca-audience"] }])),
);

const configs = readdirSync(join(root, "configs"), { recursive: true })
  .filter((f) => f.endsWith(".json"))
  .map((file) => {
    const json = JSON.parse(readFileSync(join(root, "configs", file), "utf8"));
    const servers = json.mcpServers ?? json.servers;
    return { file, server: servers?.clickambassador };
  });

let mock;
before(async () => {
  mock = await startMock();
});
after(() => mock.close());

test("there is a config for each client", () => {
  for (const client of ["claude-code", "claude-desktop", "cursor", "vscode"])
    assert.ok(configs.some((c) => c.file.startsWith(client)), client);
});

for (const { file, server } of configs) {
  test(`${file}: one server named clickambassador, no real token`, () => {
    assert.ok(server, "a server named clickambassador");
    const text = JSON.stringify(server);
    assert.doesNotMatch(text.replaceAll("REPLACE_ME", ""), /ca_(org|cre)_[A-Za-z0-9]/);
  });

  if (server?.url) {
    test(`${file}: the hosted endpoint with a Bearer header`, () => {
      assert.equal(server.url, "https://clickambassador.com/api/mcp");
      assert.match(server.headers.Authorization, /^Bearer \$\{.+\}$/);
    });
  } else if (server) {
    test(`${file}: starts as written and offers the tools its flags allow`, async () => {
      assert.equal(server.command, "npx");
      assert.deepEqual(server.args.slice(0, 2), ["-y", "@clickambassador/mcp"]);
      const flags = server.args.slice(2);
      const audience = flags.includes("--audience") ? flags[flags.indexOf("--audience") + 1] : "business";
      // The same package and flags, from node_modules instead of the registry, pointed at the mock.
      const transport = new StdioClientTransport({
        command: process.execPath,
        args: [join(root, "node_modules/@clickambassador/mcp/dist/bin.js"), ...flags],
        env: {
          PATH: process.env.PATH,
          CLICKAMBASSADOR_API_KEY: audience === "creator" ? "ca_cre_test" : "ca_org_test",
          CLICKAMBASSADOR_BASE_URL: mock.url,
          CLICKAMBASSADOR_CONFIG_DIR: join(root, "node_modules/.cache/none"),
        },
      });
      const client = new Client({ name: "quickstart-mcp-test", version: "0.1.0" });
      await client.connect(transport);
      try {
        const { tools } = await client.listTools();
        const names = tools.map((t) => t.name);
        assert.ok(names.includes("me_get"));
        assert.ok(names.every((n) => flagsOf[n]), "every tool is an operation of the API document");
        assert.ok(names.every((n) => ["any", audience].includes(flagsOf[n].audience)), `only ${audience} tools`);
        if (flags.includes("--no-money") || flags.includes("--read-only"))
          assert.deepEqual(names.filter((n) => flagsOf[n].moneyMovement), [], "no tool that moves money");
        if (flags.includes("--read-only")) assert.deepEqual(names.filter((n) => flagsOf[n].mutates), [], "no tool that changes anything");
        else assert.ok(names.includes(audience === "creator" ? "creator_campaigns_join" : "campaigns_publish"));

        // A call goes through to the API with the token, and a dry run is sent as one.
        const n = mock.calls.length;
        const me = await client.callTool({ name: "me_get", arguments: {} });
        assert.equal(me.isError, false);
        if (!flags.includes("--read-only")) {
          const [tool, id] = audience === "creator" ? ["creator_campaigns_join", "creator.campaigns.join"] : ["campaigns_publish", "campaigns.publish"];
          const dry = await client.callTool({ name: tool, arguments: { id: "3f2a8c1e-5b7d-4e9a-8c1b-2d3e4f5a6b7c", dry_run: true } });
          assert.equal(dry.isError, false);
          assert.equal(mock.calls.slice(n).find((c) => c.id === id).query.dry_run, "true");
        }
        // A hidden tool cannot be called by name.
        const hidden = await client.callTool({ name: "campaigns_fund", arguments: { id: "x", amountCents: 100 } });
        assert.equal(hidden.isError, true);
        assert.ok(!mock.calls.slice(n).some((c) => c.id === "campaigns.fund"));
      } finally {
        await client.close();
      }
    });
  }
}

test("live: the hosted endpoint refuses a call without a token", { skip: process.env.LIVE !== "1" }, async () => {
  const res = await fetch("https://clickambassador.com/api/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  assert.equal(res.status, 401);
});

test("every tool named in the docs is an operation of the API document", () => {
  for (const file of ["README.md", "PROMPTS.md"]) {
    const names = readFileSync(join(root, file), "utf8").match(/`[a-z]+(_[a-z]+)+`/g) ?? [];
    const unknown = names.map((n) => n.slice(1, -1)).filter((n) => !flagsOf[n] && !["dry_run", "idempotency_key", "rate_limited", "not_found"].includes(n));
    assert.deepEqual(unknown, [], file);
  }
});
