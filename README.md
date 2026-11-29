# Verita

Verita is a community funding application with a Next.js frontend and a Solana Anchor escrow program.

## Local setup

1. Copy `.env.example` to `.env.local`. Set the Supabase URL and publishable key as browser variables. Set `SUPABASE_SERVICE_ROLE_KEY`, `FIRECRAWL_API_KEY`, and `GEMINI_API_KEY` only as server environment variables; never prefix them with `NEXT_PUBLIC_`.
2. Install project dependencies with `npm ci`. This project includes the Supabase CLI as a development dependency.
3. Authenticate and link the hosted Supabase project with `npm exec supabase -- login` and `npm exec supabase -- link --project-ref <project-ref>`.
4. Preview pending remote migrations with `npm exec supabase -- db push --dry-run --remote`, review the output, then apply them with `npm exec supabase -- db push --remote`. The CLI asks for confirmation and skips migrations already recorded. The migrations create the core schema, harden role and evidence access, and store assessment sources.
5. Run `npm run dev`.
6. Build the Anchor program with `anchor build`; keep its generated IDL synchronized with `app/lib/anchor.ts` before deploying. Configure the devnet program ID in `NEXT_PUBLIC_VERITA_PROGRAM_ID`.

## Accounts, profiles, and testing

- Sign in at /login; reviewers have a dedicated /reviewer/login entry. Administrators can invite up to three reviewer accounts from Dashboard → Manage Reviewers. Supabase Auth sends the invitation; reviewers then use the reviewer login page. For local testing, allow both http://localhost:3000/reviewer/login and http://127.0.0.1:3000/reviewer/login in Supabase Auth URL Configuration and enable email delivery.
- Profile & Settings lets each signed-in user update their name, request an email change, change their password, review the current browser session, sign out other sessions, and connect a Phantom wallet.
- The dashboard loads role-specific account totals from Supabase rather than showing demo figures.
- Solana browser and server requests are restricted to Devnet. The app ignores an RPC URL that is not a Devnet HTTPS endpoint and falls back to the public Devnet RPC. Use Devnet SOL only; request it from the [Solana Devnet faucet](https://faucet.solana.com/). Deploy and test the Anchor program on Devnet only; do not use Mainnet during this phase.

## Security and live-deployment notes

- The browser uses only the Supabase publishable key. Never expose a Supabase service-role key, Gemini key, Firecrawl key, or Solana private key. The AI endpoint uses the service-role key only after authenticating the caller and checking project access, to save the generated report without opening client-side assessment inserts.
- Project submissions require a Supabase session. Role assignment, project decisions, milestone state, and private evidence access are enforced by the migrations and Row Level Security.
- Public project discovery and detail pages read approved Supabase projects and show totals from server-verified contribution rows. The showcase data remains a fallback when Supabase is not configured.
- Project submissions accept public source URLs, creator notes, and private PDF/image evidence uploads. Creator and reviewer pages create one-minute signed links after the evidence RLS policy grants access.
- The assessment endpoint requires a signed-in creator/reviewer, loads public URL evidence, saves the advisory report and supporting source content through the server-only service key, and limits each user to five requests per hour. The creator assessment panel and reviewer workspace show saved reports; human reviewers remain responsible for decisions. Configure Firecrawl and Gemini keys only in the server environment. `VERITA_ASSESSMENT_DEMO_FALLBACK=true` enables a persisted, clearly labeled sample report only when Gemini fails; leave it false outside a demonstration.
- After a human reviewer approves a proposal, its creator can link a wallet, initialize the project PDA and all milestone allocations in one Anchor transaction, and synchronize the result through a server verifier. The transaction must match the approved recipient, funding target, and milestone amounts.
- Wallet linking requires a Phantom-signed, time-limited message. Contributions are inserted into Supabase only after the server checks the confirmed Anchor instruction, signed donor, project, receipt PDA, vault PDA, amount, and transaction result. Public and creator funding totals include only verified contribution rows.
- Creators can submit milestone progress notes and private evidence. Reviewers can approve on-chain; the server records only confirmed approval instructions. After two different reviewers have approved, a reviewer can request the contract release; the server verifies the release accounts and signature before marking the milestone released.
- The Anchor program must be built, tested, deployed to Devnet, and initialized with the administrator/reviewer set. Keep its generated IDL synchronized with `app/lib/anchor.ts`; the current frontend IDL is a hand-maintained subset and is not sufficient for every program instruction.
- **Do not deploy the current Anchor program to a public cluster until `initialize_config` is bound to the upgrade authority or another preconfigured bootstrap authority.** In the current source, the first caller can choose the administrator and reviewers, and the existing LiteSVM test uses an arbitrary signer.
- Administrator profiles must be provisioned through trusted Supabase administration. Public signup accepts only creator or donor roles; reviewer access is granted only by the authenticated admin invitation endpoint.
