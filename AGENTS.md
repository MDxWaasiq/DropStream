# DropStream

This directory contains the DropStream Next.js application.

## Layout

- `app/` contains App Router pages and route handlers.
- `components/` contains reusable interface components.
- `lib/` contains application logic and integration boundaries.
- `supabase/migrations/` contains database migrations.
- `tests/` contains deterministic application tests.

## Conventions

Use strict TypeScript, React 19, Tailwind CSS v4 and the Next.js 16 App Router. Keep application logic separate from UI and external integrations. Use `proxy.ts` for Next.js proxy handling. Keep provider credentials server-side. Private drops must never be sent to external AI providers. Do not store credentials in database records.

## Verification

Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` after changes. Keep tests deterministic and independent of live services. Preserve unrelated changes in the parent repository. Do not commit or push without an explicit request.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
