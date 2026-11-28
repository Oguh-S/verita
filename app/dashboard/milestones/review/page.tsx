"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { approveMilestoneOnChain, releaseMilestoneFunds } from "@/lib/anchor";
import { connectAndBindWallet } from "@/lib/solana";
import { supabase } from "@/lib/supabase";

type Project = { id: string; title: string; status: string; on_chain_address: string | null; recipient_wallet: string };
type Milestone = { id: string; project_id: string; sequence: number; title: string; description: string; amount_lamports: number; status: string; project?: Project };
type Evidence = { id: string; title: string | null; content: string | null; source_url: string | null; storage_path: string | null };
type Approval = { milestone_id: string; reviewer_id: string; transaction_signature: string | null };

export default function MilestoneReviewPage() {
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [evidence, setEvidence] = useState<Record<string, Evidence[]>>({});
  const [approvals, setApprovals] = useState<Record<string, Approval[]>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!supabase) { setMessage("Supabase is not configured."); setLoading(false); return; }
    const { data: rows, error } = await supabase.from("milestones").select("id,project_id,sequence,title,description,amount_lamports,status").in("status", ["submitted", "approved"]).order("created_at");
    if (error) { setMessage(error.message); setLoading(false); return; }
    const pendingRows = (rows || []) as Milestone[];
    if (!pendingRows.length) { setMilestones([]); setLoading(false); return; }
    const milestoneIds = pendingRows.map((row) => row.id);
    const projectIds = [...new Set(pendingRows.map((row) => row.project_id))];
    const [{ data: projectRows }, { data: evidenceRows }, { data: approvalRows }] = await Promise.all([
      supabase.from("projects").select("id,title,status,on_chain_address,recipient_wallet").in("id", projectIds),
      supabase.from("evidence").select("id,project_id,milestone_id,title,content,source_url,storage_path").in("milestone_id", milestoneIds),
      supabase.from("reviewer_decisions").select("milestone_id,reviewer_id,transaction_signature").in("milestone_id", milestoneIds).eq("decision", "approved"),
    ]);
    const projectMap = new Map(((projectRows || []) as Project[]).map((project) => [project.id, project]));
    setMilestones(pendingRows.map((row) => ({ ...row, project: projectMap.get(row.project_id) })));
    const groupedEvidence: Record<string, Evidence[]> = {};
    for (const row of evidenceRows || []) groupedEvidence[row.milestone_id] = [...(groupedEvidence[row.milestone_id] || []), row as Evidence];
    setEvidence(groupedEvidence);
    const groupedApprovals: Record<string, Approval[]> = {};
    for (const row of approvalRows || []) groupedApprovals[row.milestone_id] = [...(groupedApprovals[row.milestone_id] || []), row as Approval];
    setApprovals(groupedApprovals);
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);

  async function act(milestone: Milestone, action: "approve" | "release") {
    if (!supabase || busy) return;
    if (!milestone.project?.on_chain_address) { setMessage("This project has not initialized its Solana escrow."); return; }
    setBusy(milestone.id); setMessage("");
    try {
      await connectAndBindWallet();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Sign in again before taking a reviewer action.");
      const signature = action === "approve"
        ? await approveMilestoneOnChain(milestone.project.on_chain_address, milestone.sequence)
        : await releaseMilestoneFunds(milestone.project.on_chain_address, milestone.sequence, milestone.project.recipient_wallet);
      const response = await fetch("/api/milestones/verify-action", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ milestoneId: milestone.id, action, signature }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The chain action could not be recorded.");
      setMessage(action === "approve"
        ? result.thresholdReached ? "Second distinct reviewer approval verified. Funds may now be released." : "Reviewer approval verified on Solana. A second distinct reviewer is required."
        : "Milestone release verified on Solana and saved to the project record.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Reviewer action failed.");
    } finally { setBusy(null); }
  }

  async function openEvidence(item: Evidence) {
    if (item.source_url) { window.open(item.source_url, "_blank", "noopener,noreferrer"); return; }
    if (!item.storage_path || !supabase) return;
    const { data, error } = await supabase.storage.from("evidence").createSignedUrl(item.storage_path, 60);
    if (error || !data?.signedUrl) { setMessage(error?.message || "Evidence could not be opened."); return; }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  return <div className="dashboardContent">
    <section className="dashboardWelcome"><div><span className="dashboardEyebrow">ON-CHAIN MILESTONE REVIEW</span><h1>Milestone verification</h1><p>Review submitted private evidence. The program enforces the distinct 2-of-3 approval threshold and release conditions.</p></div><Link href="/dashboard/reviews" className="dashboardSecondaryButton">Project review queue</Link></section>
    {message && <p role="status">{message}</p>}
    {loading ? <p role="status">Loading milestone submissions…</p> : milestones.length === 0 ? <section className="dashboardPanel"><h2>No milestones awaiting review</h2><p>Submitted milestone evidence appears here after the creator uploads it.</p></section> : <div className="milestoneList">{milestones.map((milestone) => {
      const votes = approvals[milestone.id] || [];
      const evidenceRows = evidence[milestone.id] || [];
      return <article className="milestoneCard" key={milestone.id}>
        <div className="milestoneCardTop"><div className="milestoneNumber">{String(milestone.sequence).padStart(2, "0")}</div><div className="milestoneDetails"><span>{milestone.project?.title || "Project"}</span><h2>{milestone.title}</h2><p>{milestone.description}</p></div><span className="milestoneUpcoming">{milestone.status.replaceAll("_", " ")}</span></div>
        <div className="milestoneMeta"><div><span>ALLOCATION</span><strong>{(Number(milestone.amount_lamports) / 1_000_000_000).toLocaleString()} SOL</strong></div><div><span>EVIDENCE</span><strong>{evidenceRows.length} items</strong></div><div><span>VERIFIED APPROVALS</span><strong>{votes.length} / 2</strong></div></div>
        {votes.map((vote) => vote.transaction_signature ? <p key={vote.reviewer_id}><a href={`https://explorer.solana.com/tx/${vote.transaction_signature}?cluster=devnet`} target="_blank" rel="noreferrer">Verify reviewer approval ↗</a></p> : null)}
        <section className="dashboardPanel"><h3>Submitted evidence</h3>{evidenceRows.length ? evidenceRows.map((item) => <p key={item.id}><strong>{item.title || "Evidence"}</strong>{item.content ? ` — ${item.content}` : ""}{item.source_url || item.storage_path ? <> <button type="button" className="dashboardSecondaryButton" onClick={() => void openEvidence(item)}>{item.source_url ? "Open source" : "Open secure file"}</button></> : null}</p>) : <p>No evidence attached.</p>}</section>
        <div className="decisionActions"><span>Project escrow: {milestone.project?.on_chain_address ? "initialized" : "not initialized"}</span><div>{milestone.status === "submitted" && <button type="button" className="dashboardPrimaryButton" disabled={busy === milestone.id || !milestone.project?.on_chain_address} onClick={() => void act(milestone, "approve")}>{busy === milestone.id ? "Confirming…" : "Approve on Solana"}</button>}{milestone.status === "approved" && <button type="button" className="dashboardPrimaryButton" disabled={busy === milestone.id || !milestone.project?.on_chain_address} onClick={() => void act(milestone, "release")}>{busy === milestone.id ? "Confirming…" : "Release allocated funds"}</button>}</div></div>
      </article>;
    })}</div>}
    <footer className="dashboardFooter"><span>© 2026 Verita. Funding with purpose.</span><Link href="/about">About Verita</Link></footer>
  </div>;
}
