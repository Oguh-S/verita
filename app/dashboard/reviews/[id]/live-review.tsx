"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Project = { id: string; title: string; category: string; short_description: string; description: string; location: string; funding_goal_lamports: number; status: string; creator_id: string };
type Evidence = { id: string; title: string | null; kind: string; source_url: string | null; storage_path: string | null; content: string | null };
type Milestone = { sequence: number; title: string; description: string; amount_lamports: number; status: string };
type Assessment = { report: { demo_only?: boolean; summary?: string; risk_level?: string; recommendation?: string; findings?: Array<{ title?: string; detail?: string; status?: string }> } | null; supporting_sources: Array<{ title?: string; url?: string }> | null; created_at: string };
type Decision = "approved" | "changes_requested" | "rejected";

export default function LiveProjectReview({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<Project | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [decision, setDecision] = useState<Decision | "">("");
  const [comments, setComments] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { setMessage("Supabase is not configured."); setLoading(false); return; }
      const [{ data: { user } }, projectResult, evidenceResult, assessmentResult] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("projects").select("id,title,category,short_description,description,location,funding_goal_lamports,status,creator_id").eq("id", projectId).maybeSingle(),
        supabase.from("evidence").select("id,title,kind,source_url,storage_path,content").eq("project_id", projectId).order("created_at", { ascending: false }),
        supabase.from("assessments").select("report,supporting_sources,created_at").eq("project_id", projectId).eq("status", "completed").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      ]);
      if (!active) return;
      if (!user) setMessage("Sign in to review project submissions.");
      if (projectResult.error || !projectResult.data) setMessage(projectResult.error?.message || "Project was not found or is not available to your account.");
      else setProject(projectResult.data as Project);
      if (evidenceResult.data) setEvidence(evidenceResult.data as Evidence[]);
      if (assessmentResult.data) setAssessment(assessmentResult.data as Assessment);
      const { data: milestoneRows } = await supabase.from("milestones").select("sequence,title,description,amount_lamports,status").eq("project_id", projectId).order("sequence");
      if (active && milestoneRows) setMilestones(milestoneRows as Milestone[]);
      if (active) setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [projectId]);

  async function openEvidence(item: Evidence) {
    if (item.source_url) { window.open(item.source_url, "_blank", "noopener,noreferrer"); return; }
    if (!item.storage_path || !supabase) return;
    const { data, error } = await supabase.storage.from("evidence").createSignedUrl(item.storage_path, 60);
    if (error || !data?.signedUrl) { setMessage(error?.message || "Evidence could not be opened."); return; }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function submitDecision() {
    if (!supabase || !project || !decision || busy) return;
    setBusy(true); setMessage("");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(false); setMessage("Sign in again before submitting a decision."); return; }
    const { error: insertError } = await supabase.from("reviewer_decisions").insert({
      project_id: project.id, milestone_id: null, reviewer_id: user.id, decision, comments: comments.trim() || null,
    });
    if (insertError) {
      setBusy(false);
      setMessage(/duplicate|unique/i.test(insertError.message) ? "You already recorded a decision for this project." : insertError.message);
      return;
    }
    const nextStatus = decision === "approved" ? "approved" : decision;
    const { data: updated, error: updateError } = await supabase.from("projects").update({ status: nextStatus }).eq("id", project.id).select("id").maybeSingle();
    setBusy(false);
    if (updateError || !updated) { setMessage(`Your decision was saved, but project status could not be updated: ${updateError?.message || "the project was not updated"}`); return; }
    setProject({ ...project, status: nextStatus });
    setMessage("Your human review decision has been recorded.");
  }

  if (loading) return <div className="dashboardContent" role="status">Loading project review…</div>;
  if (!project) return <div className="dashboardContent"><p role="alert">{message || "Project unavailable."}</p><Link href="/dashboard/reviews">Back to review queue</Link></div>;
  const report = assessment?.report;
  return (
    <div className="dashboardContent">
      <div className="individualReviewBack"><Link href="/dashboard/reviews">← Back to project submissions</Link></div>
      <section className="individualReviewHero"><div><p className="eyebrow">LIVE PROJECT REVIEW</p><h1>{project.title}</h1><p>{project.short_description}</p><div className="individualReviewTags"><span>{project.category}</span><span>{project.status.replaceAll("_", " ")}</span></div></div></section>
      <div className="individualReviewGrid"><div className="individualReviewMain">
        <section className="individualReviewCard"><div className="individualReviewHeading"><h2>Proposal</h2><span>SUBMISSION DETAILS</span></div><p>{project.description}</p><div className="individualReviewFields"><div><span>Location</span><strong>{project.location}</strong></div><div><span>Funding goal</span><strong>{(Number(project.funding_goal_lamports) / 1_000_000_000).toLocaleString()} SOL</strong></div><div><span>Status</span><strong>{project.status.replaceAll("_", " ")}</strong></div></div></section>
        <section className="individualReviewCard"><div className="individualReviewHeading"><h2>Project milestones</h2><span>{milestones.length} MILESTONES</span></div>{milestones.length ? milestones.map((milestone) => <article className="detailMilestone" key={milestone.sequence}><div className="detailMilestoneNumber">{String(milestone.sequence).padStart(2, "0")}</div><div className="detailMilestoneInfo"><h3>{milestone.title}</h3><p>{milestone.description}</p><span>{(Number(milestone.amount_lamports) / 1_000_000_000).toLocaleString()} SOL</span></div><span className="detailMilestoneStatus detailMilestoneUpcoming">{milestone.status.replaceAll("_", " ")}</span></article>) : <p>No milestones attached.</p>}</section>
        <section className="individualReviewCard"><div className="individualReviewHeading"><h2>Supporting evidence</h2><span>PRIVATE FILES</span></div>{evidence.length ? evidence.map((item) => <article key={item.id}><strong>{item.title || item.kind}</strong>{item.content && <p>{item.content}</p>}{item.source_url || item.storage_path ? <button className="dashboardSecondaryButton" type="button" onClick={() => void openEvidence(item)}>{item.source_url ? "Open source" : "Open secure file"}</button> : null}</article>) : <p>No supporting evidence submitted yet.</p>}</section>
      </div><aside className="individualReviewAside"><section className="individualReviewCard"><div className="individualReviewHeading"><h2>AI assessment</h2><span>{assessment ? "SAVED REPORT" : "NO REPORT"}</span></div>{report ? <><p>{report.summary}</p><p><strong>Risk:</strong> {report.risk_level || "Not stated"}</p>{report.findings?.map((finding, index) => <p key={index}><strong>{finding.title}:</strong> {finding.detail}</p>)}<p><strong>Advisory:</strong> {report.recommendation}</p><ul>{assessment.supporting_sources?.map((source, index) => <li key={index}><a href={source.url} target="_blank" rel="noreferrer">{source.title || source.url}</a></li>)}</ul><small>{new Date(assessment.created_at).toLocaleString()}</small></> : <p>Run an assessment from the creator workspace after the Firecrawl and Gemini server keys are configured.</p>}</section></aside></div>
      <section className="individualReviewDecision"><div className="individualReviewHeading"><h2>Human review decision</h2><span>YOUR DECISION IS RECORDED</span></div><p>AI findings are advisory. Inspect the source material and make the final decision yourself.</p><div className="decisionOptions"><button type="button" className={`decisionOption decisionApprove ${decision === "approved" ? "selectedDecision" : ""}`} onClick={() => setDecision("approved")}><strong>Approve project</strong></button><button type="button" className={`decisionOption decisionRequest ${decision === "changes_requested" ? "selectedDecision" : ""}`} onClick={() => setDecision("changes_requested")}><strong>Request changes</strong></button><button type="button" className={`decisionOption decisionReject ${decision === "rejected" ? "selectedDecision" : ""}`} onClick={() => setDecision("rejected")}><strong>Reject project</strong></button></div><label htmlFor="liveReviewComments">Comments</label><textarea id="liveReviewComments" rows={4} value={comments} onChange={(event) => setComments(event.target.value)} placeholder="Explain your decision and any follow-up needed."/><button className="decisionSubmit" type="button" disabled={!decision || busy} onClick={() => void submitDecision()}>{busy ? "Saving decision…" : "Record human decision"}</button>{message && <p role="status">{message}</p>}</section>
    </div>
  );
}
