@AGENTS.md

# n8n-nodes-fluentcart — project rules

## What this is

- n8n community node for FluentCart, the WordPress e-commerce plugin by WPManageNinja. Package `n8n-nodes-fluentcart`, repo `otaku-solutions/n8n-nodes-fluentcart`, MIT. The FluentCart REST API has 449 documented operations in 26 modules; the node covers the store-automation core first (orders, customers, products, coupons, subscriptions, Pro licenses) and grows by beads issue.
- Target: verified community node, installable on n8n Cloud.
- Shape: one action node (`nodes/Fluentcart`, declarative with programmatic hooks), one trigger node (`nodes/FluentcartTrigger`, polling), one credential (`credentials/FluentcartApi.credentials.ts`).
- Built from the FluentCRM package (`otaku-solutions/n8n-nodes-fluentcrm`), the template for every WPManageNinja node. `nodes/Fluentcart/shared/` is copied from it, not imported (verified nodes can't have runtime dependencies). Fix a shared bug in both repos.

## Read first

- `AGENTS.md` and `.agents/*.md`: n8n's own guidance on nodes, credentials, properties and versioning. Not repeated here; do not edit them.
- `docs/n8n-node-checklist.md`: every n8n requirement with its status here. Check it before a PR is merged.
- `.claude/rules/*.md`: FluentCart API facts, vendor docs first, node UX, credentials and secrets, the build/lint/test gate, release and publish, branching.
- `docs/research/fluentcart-api.md`: the build contract. §3 the resource → operation map, §4 the gotchas, §6 the items still to verify. `docs/research/fluentcart-operations.json` has all 449 operations (method, path, permission, Pro flag, parameters, body and response keys), extracted from the vendor OpenAPI.
- `docs/research/n8n-node-standards.md` and `docs/n8n/`: n8n toolchain research and n8n's own docs and lint rules, copied.

## Commands

`npm run dev` | `build` | `lint` | `lint:fix` | `test` | `release` (rules for each are in `.claude/rules/`).

## Work tracking

Beads (`bd`, prefix `fluentcart`, DoltHub remote `chowderr/fluentcart`). Start with `bd list --status in_progress`, then `bd ready`. Milestones: Foundation → MVP → Pro → Release.
