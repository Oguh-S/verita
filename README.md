# Verita

Verita is a community funding application with a Next.js frontend and a Solana Anchor escrow program.

## Local setup

1. Copy `.env.example` to `.env.local` and add only the Supabase project URL and publishable key to browser variables. Keep `FIRECRAWL_API_KEY` and `GEMINI_API_KEY` server-only.
2. In Supabase SQL Editor, run `supabase/migrations/202611280001_verita_core.sql` once. It creates profiles, projects, milestones, evidence, contributions, assessments, reviewer decisions, RLS policies, and the private `evidence` bucket.
3. Run `npm run dev`.
4. Build the Anchor program with `anchor build`; keep its generated IDL synchronized with `app/lib/anchor.ts` before deploying. Configure the devnet program ID in `NEXT_PUBLIC_VERITA_PROGRAM_ID`.

## Security and live-deployment notes

- The browser uses only the Supabase publishable key. Never expose a Supabase service-role key, Gemini key, Firecrawl key, or Solana private key.
- Project submissions require a Supabase session. Evidence and reviewer decisions are enforced with Row Level Security.
- Firecrawl/Gemini assessments are advisory and the endpoint explicitly leaves approval to human reviewers.
- Phantom signs escrow transactions locally. `contributeToEscrow` derives the receipt and vault PDAs used by the deployed Anchor program; it cannot transact until the project has an on-chain address and the program is deployed on the configured cluster.
- Before production, restrict the `storage.objects` read policy to evidence paths belonging to a project the caller may read, and apply the migration through the Supabase CLI so changes are tracked.
