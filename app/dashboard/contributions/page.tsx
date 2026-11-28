"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Contribution = { id: string; amount_lamports: number; transaction_signature: string; verified_at: string | null; created_at: string; project: { id: string; title: string } | null };
const sol = (amount: number) => `${(amount / 1_000_000_000).toLocaleString(undefined, { maximumFractionDigits: 4 })} SOL`;

export default function ContributionsPage() {
  const [items, setItems] = useState<Contribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { setMessage("Supabase is not configured."); setLoading(false); return; }
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) { setMessage("Sign in to view your contributions."); setLoading(false); return; }
      const { data, error } = await supabase.from("contributions")
        .select("id,amount_lamports,transaction_signature,verified_at,created_at,project:projects!contributions_project_id_fkey(id,title)")
        .eq("contributor_id", user.id)
        .order("created_at", { ascending: false });
      if (!active) return;
      if (error) setMessage(error.message);
      else setItems((data || []) as unknown as Contribution[]);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, []);
  const verified = items.filter((item) => item.verified_at);
  const total = verified.reduce((sum, item) => sum + Number(item.amount_lamports), 0);
  return <div className="dashboardContent">
    <section className="dashboardWelcome"><div><span className="dashboardEyebrow">YOUR COMMUNITY IMPACT</span><h1>My Contributions</h1><p>Every entry shown as verified has been matched by the server to a confirmed Solana transaction.</p></div><Link href="/projects" className="dashboardPrimaryButton">Explore projects →</Link></section>
    <section className="myProjectSummary"><div><span>Verified contributions</span><strong>{String(verified.length).padStart(2, "0")}</strong></div><div><span>Total verified</span><strong>{sol(total)}</strong></div><div><span>Awaiting verification</span><strong>{String(items.length - verified.length).padStart(2, "0")}</strong></div></section>
    {loading ? <p role="status">Loading your verified contribution history…</p> : message ? <p role="alert">{message}</p> : items.length === 0 ? <section className="dashboardPanel"><h2>No contributions recorded</h2><p>When you contribute to a project with an active on-chain escrow, the transaction will appear here after verification.</p></section> : <section className="dashboardPanel"><div className="dashboardPanelHeading"><div><span className="dashboardEyebrow">TRANSACTION HISTORY</span><h2>Verified on Solana</h2></div></div><div className="adminTableWrapper"><table className="adminManagementTable"><thead><tr><th>Project</th><th>Amount</th><th>Status</th><th>Recorded</th><th>Verification</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><Link href={`/projects/${item.project?.id || ""}`}>{item.project?.title || "Project"}</Link></td><td>{sol(Number(item.amount_lamports))}</td><td>{item.verified_at ? "Verified" : "Pending"}</td><td>{new Date(item.created_at).toLocaleString()}</td><td><a href={`https://explorer.solana.com/tx/${item.transaction_signature}?cluster=devnet`} target="_blank" rel="noreferrer">View transaction ↗</a></td></tr>)}</tbody></table></div></section>}
    <footer className="dashboardFooter"><span>© 2026 Verita. Funding with purpose.</span><Link href="/transparency">Transparency</Link></footer>
  </div>;
}
