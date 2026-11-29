import SiteHeader from "@/components/site-header";
import BrandLockup from "@/components/brand-lockup";
import Link from "next/link";
import { Connection, PublicKey } from "@solana/web3.js";
import { getTrustedSupabaseServerClient } from "@/lib/supabase-server";
import { DEVNET_RPC_URL } from "@/lib/solana-network";

export const dynamic = "force-dynamic";

type ChainProject = {
  id: string;
  title: string;
  category: string;
  status: string;
  funding_goal_lamports: number;
  on_chain_address: string | null;
  contributions: Array<{ amount_lamports: number; transaction_signature: string; verified_at: string | null; created_at: string }>;
  milestones: Array<{ id: string; sequence: number; title: string; amount_lamports: number; status: string; release_signature: string | null; created_at: string }>;
};
const sol = (lamports: bigint | number) => (Number(lamports) / 1_000_000_000).toLocaleString(undefined, { maximumFractionDigits: 4 }) + " SOL";

export default async function TransparencyPage() {
  const supabase = getTrustedSupabaseServerClient();
  const result = supabase
    ? await supabase.from("projects")
      .select("id,title,category,status,funding_goal_lamports,on_chain_address,contributions(amount_lamports,transaction_signature,verified_at,created_at),milestones(id,sequence,title,amount_lamports,status,release_signature,created_at)")
      .in("status", ["approved", "funding", "funded", "completed"])
      .order("created_at", { ascending: false })
    : { data: null, error: null };
  const projects = (result.data || []) as unknown as ChainProject[];
  const contributions = projects.flatMap((project) => project.contributions
    .filter((item) => item.verified_at && item.transaction_signature)
    .map((item) => ({ project: project.title, signature: item.transaction_signature, amount: BigInt(item.amount_lamports), type: "Project contribution", at: item.created_at })));
  const releases = projects.flatMap((project) => project.milestones
    .filter((item) => item.status === "released" && item.release_signature)
    .map((item) => ({ project: project.title, signature: item.release_signature!, amount: BigInt(item.amount_lamports), type: "Milestone fund release", at: item.created_at })));
  const totalContributed = contributions.reduce((sum, item) => sum + item.amount, BigInt(0));
  const totalReleased = releases.reduce((sum, item) => sum + item.amount, BigInt(0));
  const spotlight = projects.find((item) => item.status === "funding") || projects[0] || null;
  const spotlightContributions = spotlight ? contributions.filter((item) => item.project === spotlight.title) : [];
  const spotlightReleases = spotlight ? releases.filter((item) => item.project === spotlight.title) : [];
  const spotlightRaised = spotlightContributions.reduce((sum, item) => sum + item.amount, BigInt(0));
  const spotlightReleased = spotlightReleases.reduce((sum, item) => sum + item.amount, BigInt(0));
  let escrowBalance = spotlightRaised > spotlightReleased ? spotlightRaised - spotlightReleased : BigInt(0);
  let approvals = 0;
  if (spotlight?.on_chain_address && process.env.NEXT_PUBLIC_VERITA_PROGRAM_ID) {
    try {
      const projectAddress = new PublicKey(spotlight.on_chain_address);
      const program = new PublicKey(process.env.NEXT_PUBLIC_VERITA_PROGRAM_ID);
      const [vault] = PublicKey.findProgramAddressSync([Buffer.from("vault"), projectAddress.toBuffer()], program);
      const balance = await new Connection(DEVNET_RPC_URL, "confirmed").getBalance(vault);
      escrowBalance = BigInt(balance);
    } catch {
      // Continue with verified ledger totals if the RPC cannot be reached.
    }
  }
  if (spotlight && supabase) {
    const milestoneIds = spotlight.milestones.map((item) => item.id);
    if (milestoneIds.length) {
      const { count } = await supabase.from("reviewer_decisions").select("id", { count: "exact", head: true })
        .in("milestone_id", milestoneIds).eq("decision", "approved");
      approvals = count || 0;
    }
  }
  const transactions = [...contributions, ...releases].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12);

  return (
    <main className="transparencyPage">
      <SiteHeader />
      <section className="transparencyHero">
        <div className="transparencyHeroContent"><span className="transparencyEyebrow">OPEN BOOK. REAL IMPACT.</span><h1>Every contribution.<br /><span>Accounted for.</span></h1><p>See how funds enter project escrow, remain protected on Solana, and reach recipients after the reviewer approval threshold is met.</p><span className="transparencyNetwork"><span />SOLANA DEVNET · LIVE RECORDS</span></div>
        <div className="transparencyHeroVisual">
          <div className="transparencyVisualTop"><span>VERITA FUND FLOW</span><span>01 / 03</span></div>
          <div className="fundFlowStep"><span className="fundFlowIcon">↗</span><div><strong>Contribution</strong><small>Funds enter the project vault</small></div><span className="fundFlowCheck">✓</span></div><div className="fundFlowLine" />
          <div className="fundFlowStep"><span className="fundFlowIcon goldFlow">▣</span><div><strong>Secure escrow</strong><small>Funds remain protected on-chain</small></div><span className="fundFlowCheck">✓</span></div><div className="fundFlowLine" />
          <div className="fundFlowStep"><span className="fundFlowIcon coralFlow">✓</span><div><strong>Milestone approval</strong><small>Authorised reviewers assess progress</small></div><span className="fundFlowCheck">✓</span></div><div className="fundFlowLine" />
          <div className="fundFlowStep"><span className="fundFlowIcon">↑</span><div><strong>Fund release</strong><small>Approved funds reach the recipient</small></div><span className="fundFlowCheck">✓</span></div>
        </div>
      </section>

      <section className="transparencyContent">
        <div className="transparencySectionHeading"><div><span className="transparencyEyebrow">THE NUMBERS</span><h2>Follow the funds.</h2><p>Verified Solana Devnet activity recorded by Verita.</p></div><span className="networkSnapshot">SOLANA DEVNET</span></div>
        <div className="transparencyStats">
          <article className="transparencyStat statLime"><span>Total contributed</span><strong>{sol(totalContributed)}</strong><small>Verified transaction records</small></article>
          <article className="transparencyStat statGold"><span>Total released</span><strong>{sol(totalReleased)}</strong><small>Verified milestone releases</small></article>
          <article className="transparencyStat statNavy"><span>Escrow balance</span><strong>{spotlight ? sol(escrowBalance) : "0 SOL"}</strong><small>{spotlight ? "Selected project vault" : "No active project vault"}</small></article>
          <article className="transparencyStat statCoral"><span>Reviewer approvals</span><strong>{spotlight ? approvals + " / 2" : "0 / 2"}</strong><small>{spotlight ? "Selected project's milestones" : "No approvals recorded"}</small></article>
        </div>

        {spotlight ? (
          <section className="transparencyProject">
            <div className="transparencyProjectHeading"><div><span className="transparencyEyebrow">PROJECT SPOTLIGHT</span><h2>{spotlight.title}</h2><p>{spotlight.category} · Solana Devnet</p></div><span className="transparencyProjectStatus">{spotlight.status.replaceAll("_", " ")}</span></div>
            <div className="transparencyProjectBody"><div><span>Funding goal</span><strong>{sol(BigInt(spotlight.funding_goal_lamports))}</strong></div><div><span>Total raised</span><strong>{sol(spotlightRaised)}</strong></div><div><span>Released</span><strong>{sol(spotlightReleased)}</strong></div><div><span>Current escrow</span><strong>{sol(escrowBalance)}</strong></div></div>
            <div className="transparencyProjectLink"><Link href={"/projects/" + spotlight.id}>View project details →</Link></div>
          </section>
        ) : <section className="transparencyProject"><h2>No public projects yet</h2><p>Published projects and verified fund movements will appear here.</p><Link href="/projects">Explore projects →</Link></section>}

        <section className="transparencyTransactions">
          <div className="transparencySectionHeading"><div><span className="transparencyEyebrow">TRANSACTION HISTORY</span><h2>Movement of funds.</h2><p>Every entry links to its confirmed Devnet transaction.</p></div></div>
          <div className="transparencyTableWrapper"><table className="transparencyTable"><thead><tr><th>Transaction</th><th>Project</th><th>Amount</th><th>Status</th></tr></thead><tbody>
            {result.error ? <tr><td colSpan={4}>Transaction history could not be loaded.</td></tr> : transactions.length ? transactions.map((item) => <tr key={item.signature}><td><strong>{item.type}</strong><small><a href={"https://explorer.solana.com/tx/" + item.signature + "?cluster=devnet"} target="_blank" rel="noreferrer">{item.signature}</a></small></td><td>{item.project}</td><td className="transparencyAmount">{item.type === "Project contribution" ? "+" : "−"}{sol(item.amount)}</td><td><span className="transparencyTransactionStatus">Confirmed</span></td></tr>) : <tr><td colSpan={4}>No verified transactions yet.</td></tr>}
          </tbody></table></div>
        </section>
        <section className="transparencyPromise"><div><span className="transparencyEyebrow">OUR COMMITMENT</span><h2>Trust should be visible, not just promised.</h2><p>Verita combines on-chain transaction records, milestone-based fund releases and human review to make community funding more accountable.</p></div><Link href="/how-it-works">Understand how it works →</Link></section>
      </section>
      <footer className="transparencyFooter"><BrandLockup className="dashboardLogo" /><span>© 2026 Verita. Funding with purpose.</span><Link href="/about">About Verita</Link></footer>
    </main>
  );
}
