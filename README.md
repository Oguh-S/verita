# Verita

Verita is a community funding application with a Next.js frontend and a Solana Anchor escrow program.

## Local setup

1. Copy `.env.example` to `.env.local`. Set the Supabase URL and publishable key as browser variables. Set `SUPABASE_SERVICE_ROLE_KEY`, `FIRECRAWL_API_KEY`, and `GEMINI_API_KEY` only as server environment variables; never prefix them with `NEXT_PUBLIC_`.
2. Apply the Supabase migrations in order: `supabase/migrations/202611280001_verita_core.sql`, then `supabase/migrations/202611280002_harden_access_policies.sql`. The second migration blocks self-assigned reviewer/admin roles, client-side project approval, private evidence leaks, and unverified contribution inserts. Prefer `supabase db push` so migration history stays tracked.
3. Run `npm run dev`.
4. Build the Anchor program with `anchor build`; keep its generated IDL synchronized with `app/lib/anchor.ts` before deploying. Configure the devnet program ID in `NEXT_PUBLIC_VERITA_PROGRAM_ID`.

## Security and live-deployment notes

- The browser uses only the Supabase publishable key. Never expose a Supabase service-role key, Gemini key, Firecrawl key, or Solana private key. The AI endpoint uses the service-role key only after authenticating the caller and checking project access, to save the generated report without opening client-side assessment inserts.
- Project submissions require a Supabase session. Role assignment, project decisions, milestone state, and private evidence access are enforced by the migrations and Row Level Security.
- Public project discovery and detail pages read approved Supabase projects; the existing showcase data remains a fallback when Supabase is not configured. Funding totals are labeled as not yet synchronized because contribution records are intentionally blocked until verified server-side.
- Evidence forms currently accept public source URLs; private evidence file upload and signed download links still need a frontend flow.
- The assessment endpoint requires a signed-in creator/reviewer, loads project evidence from Supabase, and saves an advisory report using the server-only service key. It limits each user to five requests per hour. Human reviewers remain responsible for decisions. Configure `FIRECRAWL_API_KEY` and `GEMINI_API_KEY` only in the server environment. The assessment dashboard and reviewer decision screens still need to be connected to saved reports and decisions.
- Phantom can send a contribution to a project only when its Supabase record is marked `funding` and has a valid `on_chain_address`. The receipt and vault PDAs are derived by the Anchor client. Contributions are not yet recorded in the database or reflected in public totals.
- Contributions cannot be inserted through the browser API after the hardening migration because client-submitted signatures are not independently verified. Add a server-side Solana transaction verifier before recording contribution rows.
- The Anchor program must be built, tested, deployed to Devnet, and initialized with the administrator/reviewer set. Keep its generated IDL synchronized with `app/lib/anchor.ts`; the current frontend IDL is a hand-maintained subset and is not sufficient for every program instruction.
- **Do not deploy the current Anchor program to a public cluster yet.** `initialize_config` lets the first caller choose the administrator and all reviewers. Bind initialization to the program upgrade authority (or an equivalent preconfigured authority) and update the LiteSVM tests before deployment; the current test explicitly uses an arbitrary signer.
- Reviewer/admin profiles must be provisioned through trusted Supabase administration. Public signup accepts only creator or donor roles.
