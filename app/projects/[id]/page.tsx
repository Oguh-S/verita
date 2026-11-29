import SiteHeader from "@/components/site-header";
import BrandLockup from "@/components/brand-lockup";
import PaymentQr from "./payment-qr";
import { notFound } from "next/navigation";
import { getTrustedSupabaseServerClient } from "@/lib/supabase-server";
import { Connection, PublicKey } from "@solana/web3.js";
import { DEVNET_RPC_URL } from "@/lib/solana-network";
import ContributeForm from "./contribute-form";

export const dynamic = "force-dynamic";

type ProjectRow = {
  id: string;
  title: string;
  category: string;
  short_description: string;
  description: string;
  location: string;
  image_url: string | null;
  funding_goal_lamports: number;
  recipient_wallet: string;
  status: string;
  on_chain_address: string | null;
  milestones: Array<{ sequence: number; title: string; amount_lamports: number; status: string; release_signature: string | null }>;
  contributions: Array<{ amount_lamports: number; verified_at: string | null }>;
};

function sol(lamports: bigint) {
  return (Number(lamports) / 1_000_000_000).toLocaleString(undefined, { maximumFractionDigits: 4 });
}

async function getLiveProject(id: string) {
  const supabase = getTrustedSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("projects")
    .select("id,title,category,short_description,description,location,image_url,funding_goal_lamports,recipient_wallet,status,on_chain_address,milestones(sequence,title,amount_lamports,status,release_signature),contributions(amount_lamports,verified_at)")
    .eq("id", id)
    .in("status", ["approved", "funding", "funded", "completed"])
    .maybeSingle();
  if (error || !data) return null;
  const project = data as unknown as ProjectRow;
  const raisedLamports = project.contributions
    .filter((item) => item.verified_at)
    .reduce((total, item) => total + BigInt(item.amount_lamports), BigInt(0));
  const releasedLamports = project.milestones
    .filter((milestone) => milestone.status === "released" && milestone.release_signature)
    .reduce((total, milestone) => total + BigInt(milestone.amount_lamports), BigInt(0));
  let escrowLamports = raisedLamports > releasedLamports ? raisedLamports - releasedLamports : BigInt(0);
  if (project.on_chain_address && process.env.NEXT_PUBLIC_VERITA_PROGRAM_ID) {
    try {
      const projectKey = new PublicKey(project.on_chain_address);
      const programKey = new PublicKey(process.env.NEXT_PUBLIC_VERITA_PROGRAM_ID);
      const [vault] = PublicKey.findProgramAddressSync([Buffer.from("vault"), projectKey.toBuffer()], programKey);
      const balance = await new Connection(DEVNET_RPC_URL, "confirmed").getBalance(vault);
      escrowLamports = BigInt(balance);
    } catch {
      // The database totals remain available when the public RPC is temporarily unavailable.
    }
  }
  return {
    ...project,
    raisedLamports,
    releasedLamports,
    escrowLamports,
    milestones: [...project.milestones].sort((a, b) => a.sequence - b.sequence),
  };
}

export default async function ProjectDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ paymentReference?: string | string[] }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  let paymentReference: string | undefined;
  if (typeof query.paymentReference === "string") {
    try {
      const parsedReference = new PublicKey(query.paymentReference);
      if (parsedReference.toBase58() === query.paymentReference) paymentReference = query.paymentReference;
    } catch {
      // Ignore an invalid return reference and generate a fresh payment request.
    }
  }
  const project = await getLiveProject(id);
  if (!project) notFound();

  const goalLamports = BigInt(project.funding_goal_lamports);
  const progress = goalLamports > BigInt(0)
    ? Math.min(Number(project.raisedLamports) / Number(goalLamports) * 100, 100)
    : 0;
  const remainingLamports = goalLamports > project.raisedLamports ? goalLamports - project.raisedLamports : BigInt(0);
  const qrAmountLamports = remainingLamports > BigInt(100_000_000) ? BigInt(100_000_000) : remainingLamports;
  const active = project.status === "funding" && Boolean(project.on_chain_address) && qrAmountLamports > BigInt(0);

  return (
    <main>
      <SiteHeader />
      <section className="projectDetailHero">
        <a href="/projects" className="backLink">← Back to projects</a>
        <span className="eyebrow darkEyebrow">{project.category}</span>
        <h1>{project.title}</h1>
        <p>{project.description}</p>
        <div className="detailHeroMeta"><span className="detailStatus"><span className="statusDot" />{project.status.replaceAll("_", " ")}</span><span>Powered by Solana Devnet</span></div>
      </section>

      <section className="projectDetailContent">
        <div className="projectDetailMain">
          <div className="detailImage" style={{ backgroundImage: "url('" + (project.image_url || "https://images.unsplash.com/photo-1538300342682-cf57afb97285") + "')", backgroundSize: "cover", backgroundPosition: "center" }} />
          <div className="detailSection"><span className="eyebrow darkEyebrow">THE INITIATIVE</span><h2>Why this project matters</h2><p>{project.short_description}</p><p>{project.description}</p></div>
          <div className="detailSection">
            <span className="eyebrow darkEyebrow">PROJECT ROADMAP</span><h2>Milestones</h2>
            <div className="milestoneList">
              {project.milestones.length === 0 && <p>No milestones have been added.</p>}
              {project.milestones.map((milestone) => (
                <div className="milestoneItem" key={milestone.sequence}>
                  <div className="milestoneNumber">{String(milestone.sequence).padStart(2, "0")}</div>
                  <div className="milestoneInfo"><h3>{milestone.title}</h3><span>{sol(BigInt(milestone.amount_lamports))} SOL</span></div>
                  <span className={milestone.status === "released" ? "milestoneStatus released" : "milestoneStatus upcoming"}>{milestone.status.replaceAll("_", " ")}</span>
                  {milestone.release_signature && <a href={"https://explorer.solana.com/tx/" + milestone.release_signature + "?cluster=devnet"} target="_blank" rel="noreferrer">Verify release ↗</a>}
                </div>
              ))}
            </div>
          </div>
          <div className="detailTransparency"><div className="transparencyIcon">✓</div><div><h3>Accountability comes first.</h3><p>Project contributions and approved milestone releases are verifiable on Solana. Follow the project as it develops.</p></div></div>
        </div>

        <aside className="fundingCard">
          <span className="eyebrow fundingEyebrow">PROJECT FUNDING</span>
          <h2>{sol(project.raisedLamports)} <span>SOL</span></h2>
          <p className="fundingSubtitle">Verified contributions toward {sol(goalLamports)} SOL goal</p>
          <div className="projectProgress"><div style={{ width: progress + "%" }} /></div>
          <div className="fundingStats"><span>Verified funding progress</span><strong>{progress.toFixed(1)}%</strong></div>
          <span className="fundingStatus">{project.status.replaceAll("_", " ")}</span>
          <div className="fundingNote"><strong>On-chain fund flow</strong><p>Verified contributions: {sol(project.raisedLamports)} SOL</p><p>Verified milestone releases: {sol(project.releasedLamports)} SOL</p><p>Escrow balance: {sol(project.escrowLamports)} SOL</p>
            {project.on_chain_address && <a className="escrowExplorerLink" href={"https://explorer.solana.com/address/" + project.on_chain_address + "?cluster=devnet"} target="_blank" rel="noreferrer">View project account on Solana Explorer ↗</a>}
          </div>

          <div className="qrContribution" id="contribute">
            <div className="qrHeading"><div><span className="eyebrow qrEyebrow">SUPPORT THIS PROJECT</span><h3>Contribute with Phantom</h3></div></div>
            {active ? (
              <>
                <PaymentQr
                  projectId={project.id}
                  escrowAddress={project.on_chain_address!}
                  amountLamports={qrAmountLamports.toString()}
                  initialReference={paymentReference}
                />
                <ContributeForm
                  projectId={project.id}
                  projectAddress={project.on_chain_address!}
                  maxAmountLamports={remainingLamports.toString()}
                />
              </>
            ) : <p className="qrDescription">Contributions open when the approved project escrow is active.</p>}
          </div>

          <div className="recipientInfo"><span>REGISTERED RECIPIENT</span><small>{project.recipient_wallet}</small></div>
          <div className="transparencyNote"><strong>Built for transparency.</strong><p>Contributions, milestone approvals and fund releases can be verified on Solana Devnet.</p></div>
        </aside>
      </section>

      <footer className="footer"><div className="footerMain"><div><BrandLockup className="logo footerLogo" /><p>Funding good ideas.<br />Making impact visible.</p></div></div><div className="footerBottom"><span>© 2026 Verita. Built for meaningful impact.</span></div></footer>
    </main>
  );
}
