# DropStream

DropStream is a mobile-first personal capture workspace for notes, links and attachments.

## Current scope

The interface stores drops in browser IndexedDB and synchronizes changes between tabs on the same device. Search and question matching run locally. The app includes reminders, channels, exports, a theme switcher and an installable PWA shell.

Cross-device synchronization, authentication, file extraction, AI provider integration, and the hosted API routes are not connected in this version. The question panel returns matching records rather than generated answers. Exports include attachment names and omit file contents.

## Run locally

Use Node.js 22 or later.

1. Run `npm install` in this directory.
2. Run `npm run dev`.
3. Open `http://localhost:3000`.

The app runs without environment variables. The example environment file lists the intended hosted integration settings.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

Regenerate PWA icons with `node scripts/generate-icons.mjs`.

## Hosted integration

The initial data model and hybrid ranking function are in `supabase/migrations/0001_init.sql`. The migration is a starting point and is not ready for public deployment. Authentication, storage policies, Realtime publication, API routes and provider integration remain to be completed and reviewed before using hosted data.

The installed PWA can display an offline fallback. OS share-target integration is not yet connected. iOS users can use paste and file selection in the composer.
