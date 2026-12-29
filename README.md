# DropStream

A mobile-first personal inbox for notes, links, images and PDFs, with optional AI-assisted answers.

## Current status

- Local IndexedDB storage, channel navigation, reminders, editing, pinning, copying and keyword search work in the browser.
- The Ask panel uses matching non-private drops for Gemini or Groq answers when a key is configured. Keyword-only mode works without a key.
- Index preparation extracts supplied PDF and HTML text, describes images with Gemini, and creates per-chunk embeddings. Private drops skip indexing.
- Settings supports sequential re-indexing, an estimated local storage meter and JSON/Markdown backups including attachment contents.
- The PWA includes an offline fallback and a text/URL share target on supported browsers.
- Retrieval currently uses local keywords. RRF and embedding helpers are available for future hybrid retrieval.

## Architecture

~~~text
Browser workspace
  ├─ DropRepository → IndexedDB + local channel preferences
  ├─ Keyword search → Ask panel
  └─ Next.js route handlers
       ├─ /api/index → PDF / HTML parsing → chunks → Gemini embeddings
       └─ /api/ask   → Gemini or Groq → validated citations
~~~

The repository interface is in `lib/repository.ts`. The local adapter is the active implementation.

## Local development

Use Node.js 22 or later.

~~~sh
npm ci
npm run dev
~~~

Open [localhost:3000](http://localhost:3000). No credentials are required for local capture and keyword search.

For AI, select a provider and enter a key in Settings, or configure `GEMINI_API_KEY` / `GROQ_API_KEY` in `.env.local`. See `.env.example` for model settings. Browser keys take precedence. Provider model access and quotas depend on the account.

Private drops stay in local storage and are excluded from AI requests. Browser-stored keys are accessible to the browser profile. Exported backups include drop contents and attachments, so handle them accordingly.

## Free-tier deployment target

The intended baseline is $0/month within eligible free allowances. Hosted integration is still pending and usage can exceed free limits.

| Service | Intended role |
| --- | --- |
| [Vercel Hobby](https://vercel.com/docs/plans/hobby) | Next.js hosting and functions |
| [Supabase Free](https://supabase.com/pricing) | Planned Postgres, storage and Realtime |
| [Gemini API Free](https://ai.google.dev/gemini-api/docs/pricing) | Optional embeddings and generation where the model is eligible |
| [Groq Free](https://console.groq.com/docs/billing-faqs) | Optional text generation |

Check current plan eligibility, model availability and quotas before deployment. Free-tier provider data terms can differ from paid terms.

## Verification

~~~sh
npm run typecheck
npm run lint
npm test
npm run build
~~~

GitHub Actions runs these checks on pushes and pull requests to main.

## Remaining production wiring

- [ ] Connect a hosted DropRepository implementation and cross-device synchronization.
- [ ] Complete login, database access policies and hosted file storage.
- [ ] Connect deployment-specific article fetching at the ingestion caller boundary.
- [ ] Connect stored vectors and RRF to live hybrid retrieval.
- [ ] Verify live provider calls, model access and deployment limits.

The initial SQL model is in `supabase/migrations/0001_init.sql`. The current app assumes local or otherwise restricted deployment.
