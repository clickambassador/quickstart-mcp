# Click Ambassador quickstart: MCP

[![CI](https://github.com/clickambassador/quickstart-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/clickambassador/quickstart-mcp/actions/workflows/ci.yml)

[Click Ambassador](https://clickambassador.com) is a creator-distribution marketplace: businesses run clipping campaigns
(paid per verified view) and ambassador campaigns (paid per referral outcome); creators join, publish, earn and get
paid. Its MCP server gives an assistant the whole dashboard: **one tool per API operation**, named after the operation
with underscores (`campaigns_create`, `creator_publications_submit`).

This repository is copy-paste configuration for Claude Code, Claude Desktop, Cursor and VS Code, a list of
[prompts to try](PROMPTS.md), and what the safety flags do.

There are two ways to run the server, with the same tools:

| | Hosted | Local (stdio) |
| --- | --- | --- |
| What | `https://clickambassador.com/api/mcp`, Streamable HTTP, Bearer token | `npx -y @clickambassador/mcp`, the [npm package](https://www.npmjs.com/package/@clickambassador/mcp) |
| Use it when | your client supports remote servers with a header | it does not, or you want `--read-only` / `--no-money` |
| Limits the tools by | the token's side and scopes | the token's side and scopes, plus the flags |

## What you need

- A token in `CLICKAMBASSADOR_API_KEY`: an organization token (`ca_org_...`) for a business, a personal creator token
  (`ca_cre_...`) for a creator. Create one at <https://clickambassador.com/developers> or with `ca login`
  ([CLI](https://www.npmjs.com/package/@clickambassador/cli); the local server also reads the token `ca login` stored).
  **Give it only the scopes the assistant needs, and no `money:write`** unless it must pay.
- Node 20 or later for the local server. Nothing to install for the hosted one.

## Claude Code

```sh
export CLICKAMBASSADOR_API_KEY=ca_org_...      # or ca_cre_...

# hosted
claude mcp add --transport http clickambassador https://clickambassador.com/api/mcp \
  --header "Authorization: Bearer $CLICKAMBASSADOR_API_KEY"

# local, without the tools that move money
claude mcp add clickambassador --env CLICKAMBASSADOR_API_KEY=$CLICKAMBASSADOR_API_KEY \
  -- npx -y @clickambassador/mcp --no-money
```

Or share it with a project: copy [`configs/claude-code/hosted.mcp.json`](configs/claude-code/hosted.mcp.json) or
[`configs/claude-code/stdio.mcp.json`](configs/claude-code/stdio.mcp.json) to `.mcp.json` in the project root. The
token stays in each person's environment (`${CLICKAMBASSADOR_API_KEY}` is expanded when Claude Code starts). Check with
`/mcp` inside Claude Code.

## Claude Desktop

Settings, Developer, Edit Config opens `claude_desktop_config.json`. Merge in one of:

- [`configs/claude-desktop/business.json`](configs/claude-desktop/business.json): a business, no money tools
- [`configs/claude-desktop/creator.json`](configs/claude-desktop/creator.json): a creator, no money tools
- [`configs/claude-desktop/read-only.json`](configs/claude-desktop/read-only.json): look, do not touch

```json
{
  "mcpServers": {
    "clickambassador": {
      "command": "npx",
      "args": ["-y", "@clickambassador/mcp", "--audience", "business", "--no-money"],
      "env": { "CLICKAMBASSADOR_API_KEY": "ca_org_REPLACE_ME" }
    }
  }
}
```

Replace `REPLACE_ME` with your token (this file is on your machine only), then restart Claude Desktop. To keep the
token out of the file, run `ca login` once and delete the `env` line: the server uses the stored token.

Hosted: where your plan offers custom connectors with a token, add `https://clickambassador.com/api/mcp` under
Settings, Connectors. Otherwise use the local server above.

## Cursor

`~/.cursor/mcp.json` for every project, or `.cursor/mcp.json` in one:
[`configs/cursor/hosted.json`](configs/cursor/hosted.json) or [`configs/cursor/stdio.json`](configs/cursor/stdio.json).
Cursor expands `${env:CLICKAMBASSADOR_API_KEY}` from the environment it was started in.

```json
{
  "mcpServers": {
    "clickambassador": {
      "url": "https://clickambassador.com/api/mcp",
      "headers": { "Authorization": "Bearer ${env:CLICKAMBASSADOR_API_KEY}" }
    }
  }
}
```

## VS Code

`.vscode/mcp.json` in a workspace (or MCP: Open User Configuration):
[`configs/vscode/hosted.json`](configs/vscode/hosted.json) or [`configs/vscode/stdio.json`](configs/vscode/stdio.json).
VS Code asks for the token once and stores it encrypted; it is never written to the file.

```json
{
  "inputs": [
    { "id": "clickambassador-token", "type": "promptString", "description": "Click Ambassador API token", "password": true }
  ],
  "servers": {
    "clickambassador": {
      "type": "http",
      "url": "https://clickambassador.com/api/mcp",
      "headers": { "Authorization": "Bearer ${input:clickambassador-token}" }
    }
  }
}
```

## 60 seconds as a business

With the server connected and an organization token, ask:

> Call me_get and tell me whom you act as and what you may do. Then list my campaigns with their status, budget and
> spend.

> Take the campaign "Summer clips" and dry-run publishing it. What is still missing?

## 60 seconds as a creator

With a personal creator token:

> Find the five best-paying clipping campaigns for a fitness channel on TikTok that I can still join, and explain your
> picks.

> Dry-run joining the first one, and show me my balance and my last ten ledger entries.

More, by task, in [PROMPTS.md](PROMPTS.md).

## Safety: what limits an assistant

Four layers, from the one you cannot get around to the one that is only advice:

1. **The token.** The server offers only what the token may call: its side (business or creator) and its scopes. A
   token with `campaigns:read` and `analytics:read` gives a read-only assistant however the client is configured.
   Money-moving operations need `money:write` on top of their own scope, and count against the token's daily spending
   cap. This is enforced by the API, so it holds for the hosted and the local server alike.
2. **The flags of the local server.**

   | Flag | Effect | Business tools | Creator tools |
   | --- | --- | --- | --- |
   | (none) | Everything the token allows | 191 | 106 |
   | `--no-money` | Hides the 14 tools that move money or commit it: `campaigns_fund`, `campaigns_budget_lower`, `campaigns_refund`, `orders_place`, `orders_pay`, `orders_approve`, `participations_terms_set`, `participations_activity_bonus_pay`, `publications_review`, `publications_views_approve`, `publications_metrics_record`, `conversions_report`, `creator_payouts_request`, `payout_profile_update` | 179 | 104 |
   | `--read-only` | Hides every tool that changes something (so also every money tool) | 76 | 55 |
   | `--audience business\|creator` | Only this side's tools. Default: the token's side | | |

   A hidden tool cannot be called by name either. The hosted server has no flags: there, use the token's scopes.
3. **Dry run.** Most business tools that change something take `dry_run: true` (`campaigns_create`,
   `campaigns_update`, `campaigns_publish`, `campaigns_fund`, `orders_place` and 80 more), and four creator tools
   (`creator_campaigns_join`, `creator_invitations_accept`, `creator_publications_submit`, `creator_payouts_request`):
   the API validates and answers as the real call would, and changes nothing. Ask for it: "dry-run it first".
4. **Hints and confirmations.** Each tool carries `readOnlyHint`, `destructiveHint` and `idempotentHint`, which
   clients use to decide when to ask you. Keep "always allow" for read-only tools; let the client ask for the rest.

Every mutating tool also accepts `idempotency_key`, so an assistant that repeats a step after a lost answer does not
act twice.

## Tool calls fail the same way everywhere

A failed call is a tool error in the API's envelope, which the assistant can read and act on:
`{"error":{"code":"forbidden","message":"..."}}`. The codes are in the section below.

## What is tested, and what is not

CI runs on every push with no token. It parses every file in [`configs/`](configs), checks that hosted configs point
at the right endpoint, and starts each local config exactly as written (the package and its flags) against a mock API
built from the OpenAPI document ([`mock/server.mjs`](mock/server.mjs)): it lists the tools, checks that the flags hide
what the table above says, calls `me_get`, sends a dry run and tries to call a hidden tool. Against the live API it
checks only that the hosted endpoint refuses a call without a token. **No authenticated call has been run against
production, and the configs have not been loaded into Claude Desktop, Cursor or VS Code themselves**: they follow each
client's documented format. If something does not match, please open an issue.

## How the API behaves

- **Auth.** A Bearer token in `CLICKAMBASSADOR_API_KEY`. An organization token (`ca_org_...`) acts as one member inside
  one organization and reaches the business operations; a personal creator token (`ca_cre_...`) acts as one creator.
  Create one at <https://clickambassador.com/developers>, or with `ca login` (device login, nothing to paste). Each
  operation needs a scope; give a token only the scopes the job needs. `CLICKAMBASSADOR_BASE_URL` points the client
  somewhere else (the mock in this repo, for one).
- **Errors.** `{ "error": { "code", "message", "details"? } }` with the codes `unauthorized` (401), `forbidden` (403),
  `not_found` (404), `conflict` (409), `invalid` (422, with a `details` entry per field), `rate_limited` (429),
  `unsupported` (501) and `internal` (5xx). The SDKs raise one typed error per code.
- **Pagination.** Lists answer `{ data, pagination }`. The SDK helpers walk every page; the CLI does with `--all`.
- **Idempotency.** Every mutating call carries an `Idempotency-Key` (the SDKs, the CLI and the MCP server generate one
  unless you pass yours). The first answer is replayed for 24 hours; the same key with a different request is a 409.
  Only reads and calls with a key are retried automatically.
- **Dry run.** Most business operations that change something take `dry_run` (`campaigns.create`, `campaigns.update`,
  `campaigns.publish`, `campaigns.fund`, `orders.place`, ...), and four creator ones: `creator.campaigns.join`,
  `creator.invitations.accept`, `creator.publications.submit`, `creator.payouts.request`.
  A dry run validates and answers as the real call would (HTTP 200, `X-Dry-Run: true`) and changes nothing.
- **Money safety.** Money is integer cents next to a currency, never a float. Operations that move money also need the
  `money:write` scope, which no token has unless you ask for it, and count against the token's optional daily spending
  cap. Nothing in this repository moves money unless you pass a flag that says so.
- **Rate limit.** 600 requests a minute per token, with `RateLimit-*` headers and a 429 with `Retry-After`.

## Versioning

This quickstart follows semver and is at 0.1.0. It was written against version 1.0.0 of the API document (206
operations); the snapshot is in [`openapi/openapi.json`](openapi/openapi.json), and a daily workflow opens a pull
request when the live document changes. Releases carry a source archive with a build-provenance attestation:

```sh
gh attestation verify quickstart-mcp-0.1.0.tar.gz --repo clickambassador/quickstart-mcp
```

## Links

- Developer docs: <https://clickambassador.com/developers> · API reference: <https://clickambassador.com/developers/api>
- OpenAPI document: <https://clickambassador.com/api/v1/openapi.json> · for agents: <https://clickambassador.com/llms.txt>
- SDKs, CLI and MCP server: <https://github.com/clickambassador>
- Security reports: security@clickambassador.com ([SECURITY.md](SECURITY.md)) · License: [MIT](LICENSE)
