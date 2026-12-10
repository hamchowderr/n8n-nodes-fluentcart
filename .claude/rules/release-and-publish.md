---
paths: ["package.json", "CHANGELOG.md", ".github/workflows/**", "README.md"]
---
# Release and publish

npm provenance through GitHub Actions is required for n8n verification (since 2026-05-01).

- Never run `npm publish`, `npm version` or `n8n-node release --publish` locally. A local publish has no provenance, and `prepublishOnly` blocks it anyway.
- Flow (2026-12-05, no local commands): a release is a merged PR that bumps the `package.json` version (and moves the CHANGELOG entries under it). `publish.yml` runs on every push to main, runs `npm stage publish` through Trusted Publishing (stage-only, as Chowderr chose for FluentCommunity 2026-12-05) when that version is not on npm yet, then pushes the tag. The version goes live when Chowderr approves it with 2FA on npmjs.com (account settings, Staged Packages); Claude can open that page in Chrome. Cloud sessions cannot push tags or to main, so never rely on `npm run release`.
- `npm run release` commits and pushes to `main`. This is the only permitted direct push to main, and only when Chowderr explicitly says to release (decided 2026-10-09).
- `publish.yml` keeps `permissions: { id-token: write, contents: read }` and runs `npm test` before publishing. `ci.yml` runs lint, build and test.
- Package: `n8n-nodes-fluentcart` on npm in the `otaku-solutions` org (maintainer account `chowderr`). npm auth uses Trusted Publishing for GitHub repo `otaku-solutions/n8n-nodes-fluentcart`, workflow `publish.yml`. Confirm how npm authorises the first publish of a new package before the first release.
- Release in batches, not one per fix. Never edit CHANGELOG.md by hand around a release.
- Before the n8n Creator Portal submission (https://creators.n8n.io/nodes): the repo is public and its URL matches npm `repository`; npm author matches; MIT; README covers operations, credential setup, minimum n8n version and examples; English only; no runtime dependencies; lint and `scan-community-package` are clean.
