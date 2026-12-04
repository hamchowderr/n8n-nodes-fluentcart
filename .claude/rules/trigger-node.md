---
paths: ["nodes/FluentcartTrigger/**", "test/**/*trigger*"]
---
# Trigger node

- Polling only for now. Each event is a list endpoint sorted by `id` descending; the trigger keeps the highest ID it has seen in `this.getWorkflowStaticData('node')` and emits only records above it. Never emit the same record twice.
- The first poll after activation records the cursor and emits nothing. Manual test runs (`this.getMode() === 'manual'`) return the newest record so the user sees the output shape, without moving the cursor.
- A webhook mode is a separate issue. FluentCart has a "Webhook" integration feed managed through `/integration/global-feeds`, so a webhook trigger could register itself in `create`/`delete`; whether that works by API, which events it sends and whether it signs the payload is unverified (research §6). Settle it on a live store first, and check a shared secret before emitting anything.
- No `usableAsTool` on the trigger.
