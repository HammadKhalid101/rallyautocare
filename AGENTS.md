<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Rally harness

Always read and use the project harness before changing Rally. Keep it current in the same change.
Read README.md and scripts/check-booking.ts, add regression coverage for changed behavior,
and update the relevant walkthrough in README.md. Run pnpm check against isolated local Postgres
and pnpm typecheck. Report any checks that could not run. Never run the disposable schema checks
against a shared or production database. For payment changes also verify the affected customer
and crew views in the Stripe sandbox on UAT. Keep secrets and local test scripts out of Git.
