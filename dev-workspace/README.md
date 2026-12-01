# Development workspace

This directory contains the review dashboard, its starter entries and reference art, and the Worker that serves the dashboard and playable game. The root HTML is the canonical single-file game. Workspace records and uploaded screenshots are stored by the private deployment.

## Review and release a game build

1. Change the root game HTML on a branch. In the pull request, describe the expected gameplay effects and test evidence. Preserve the execution order of the layered game overrides wherever behavior is meant to stay the same.
2. For a build ready to go live, update the root `build.json` in that same PR. Set the version and title, increment the numeric sequence, and set SHA-256 to the digest of the exact HTML bytes. For example, run `sha256sum 'The Velvet Abyss.html'`.
3. Once the PR lands on `main`, the hosted player picks up the matching file and descriptor on a subsequent visit. Allow for GitHub's raw-content cache. A missing or mismatched descriptor leaves the last verified build playable, with the bundled V14 as the initial fallback.

To roll back a released build, restore the desired HTML bytes in a new PR and publish a new, higher build sequence with those bytes' digest. Unmerged branches are for review and playtesting.

## Workspace source

Site-specific settings belong in `dev-workspace/.openai/hosting.json` and reference the private Site's existing D1 and R2 bindings. Start from `.openai/hosting.example.json` and supply the target Site's identity when deploying. Run `npm run build` from this directory to produce the Cloudflare Worker at `dist/server/index.js`. Game releases use the root build descriptor. Dashboard source changes still require a Sites deployment.
