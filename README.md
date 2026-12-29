# DropStream

DropStream is a mobile-first personal capture workspace for notes, links and attachments.

## Current scope

Drops are stored in browser IndexedDB and synchronized between tabs on the same device. The workspace includes reminders, channels, exports, themes and a PWA shell.

The Ask panel generates answers from matching non-private drops with Gemini or Groq. Without a configured key it displays keyword matches. Retrieval currently uses keywords. Embedding and reciprocal rank fusion helpers are available for future hybrid integration. Exports include attachment names and omit file contents.

## Run locally

Use Node.js 22 or later.

1. Run `npm install` in this directory.
2. Run `npm run dev`.
3. Open [localhost:3000](http://localhost:3000).

The app runs without environment variables.

## AI settings

In Settings, choose Gemini or Groq and save a key for the current session or browser. Alternatively, configure `GEMINI_API_KEY` or `GROQ_API_KEY` in the server environment. Browser keys take precedence for the selected provider. Provider calls require live credentials and model access.

When asking a question, matching non-private drop text is sent to the selected provider if a key is configured. Browser-stored keys remain accessible to the browser profile.

The PWA share target saves shared text, title and URLs to the local inbox on supported browsers. iOS users can paste or select files in the composer.

## Verification

~~~sh
npm run typecheck
npm run lint
npm test
npm run build
~~~

Regenerate PWA icons with `node scripts/generate-icons.mjs`.

## Hosted integration

The initial data model and hybrid ranking function are in `supabase/migrations/0001_init.sql`. Authentication, storage policies, Realtime publication and hosted data routes remain unimplemented. The Ask endpoint currently assumes a local or otherwise restricted deployment.

PDF and article parsing helpers accept supplied bytes and HTML, respectively. Upload extraction and outbound article fetching are not connected.
