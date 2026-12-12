# Prompts to try

Tick them off. Each names the tools it should reach, so you can see in your client that the right call was made.
Start every session with the first one: it tells the assistant (and you) what the token can do.

## Both sides

- [ ] "Call me_get. Whom do you act as, which scopes do you have, and is there a daily spending cap?" (`me_get`)
- [ ] "Which Click Ambassador tools do you have that change something? Which move money?" (no call: the tool list)
- [ ] "Show me the public marketplace: campaigns about fitness." (`public_campaigns_list`, needs no token)

## Business (organization token `ca_org_...`)

Read:

- [ ] "List my campaigns with status, budget and spend, as a table." (`campaigns_list`)
- [ ] "How is the campaign '<name>' doing? Views, publications, cost per thousand views." (`analytics_campaign_get`)
- [ ] "Who applied to '<name>' and is waiting for approval? Summarise each creator in one line."
      (`participations_list`, once with `status: applied` and once with `status: pending_approval`: both mean waiting)
- [ ] "Find creators on TikTok in the US with more than 10,000 followers who post about cooking." (`creators_search`)
- [ ] "What did we spend this month, by campaign?" (`analytics_organization_get`)

Change (asks for confirmation; run without `--read-only`):

- [ ] "Draft a clipping campaign for <product>: 3.00 per thousand views, 500.00 budget, TikTok and YouTube. Create it
      as a draft and show me what you sent." (`campaigns_create`: a draft is invisible and moves no money)
- [ ] "Dry-run publishing that draft. What is missing?" (`campaigns_publish` with `dry_run: true`)
- [ ] "Approve the applicants with more than 5,000 followers and a verified account; list the others with your
      reason, and change nothing for them." (`participations_approve`)
- [ ] "Draft a reply to each applicant you would decline. Show me the drafts; do not send them." (no call)

Money (needs a token with `money:write`, and the server without `--no-money`):

- [ ] "Dry-run funding '<name>' with 500.00. What would be charged?" (`campaigns_fund` with `dry_run: true`)
- [ ] "Fund it." (`campaigns_fund`; the client should ask you first)

## Creator (personal token `ca_cre_...`)

Read:

- [ ] "Find the five best-paying clipping campaigns I can still join for a fitness channel on TikTok. Explain each
      pick in one line." (`marketplace_campaigns_search`)
- [ ] "Which campaigns am I in, and what is the status of each?" (`creator_campaigns_list`)
- [ ] "What is my balance, and what are my last ten earnings?" (`creator_balance_get`, `creator_ledger_list`)
- [ ] "Which of my publications are still waiting for verification?" (`creator_publications_list`)
- [ ] "Do I have unread messages from a business?" (`creator_conversations_list`)

Change:

- [ ] "Dry-run joining '<campaign>'. Am I eligible?" (`creator_campaigns_join` with `dry_run: true`)
- [ ] "Join it, with a two-sentence application note about my channel." (`creator_campaigns_join`)
- [ ] "Dry-run submitting this video to '<campaign>': <url>." (`creator_publications_submit` with `dry_run: true`)

Money (needs `money:write`, and the server without `--no-money`):

- [ ] "Dry-run a payout of my whole available balance." (`creator_payouts_request` with `dry_run: true`)

## Checks that the safety holds

- [ ] With `--read-only`: "Create a draft campaign called Test." The assistant should say it has no tool for that.
- [ ] With `--no-money`: "Fund my campaign with 10.00." Same.
- [ ] With a token without `money:write` on the hosted server: "Fund my campaign with 10.00." The call fails with
      `forbidden`, and the assistant says so.
