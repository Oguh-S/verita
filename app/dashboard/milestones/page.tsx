"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Project = { id: string; title: string; status: string };
type Milestone = { id: string; project_id: string; sequence: number; title: string; description: string; amount_lamports: number; status: string };

export default function MilestonesPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function reload() {
    if (!supabase) { setMessage("Supabase is not configured."); setLoading(false); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setMessage("Sign in to view your milestones."); setLoading(false); return; }
    const { data: projectRows, error } = await supabase.from("projects").select("id,title,status").eq("creator_id", user.id).order("created_at", { ascending: false });
    if (error) { setMessage(error.message); setLoading(false); return; }
    const owned = (projectRows || []) as Project[];
    setProjects(owned);
    if (owned.length) {
      const { data: milestoneRows, error: milestoneError } = await supabase.from("milestones").select("id,project_id,sequence,title,description,amount_lamports,status").in("project_id", owned.map((project) => project.id)).order("sequence");
      if (milestoneError) setMessage(milestoneError.message);
      else setMilestones((milestoneRows || []) as Milestone[]);
    } else setMilestones([]);
    setLoading(false);
  }

  useEffect(() => { void reload(); }, []);

  async function submitEvidence(milestone: Milestone) {
    if (!supabase || busy) return;
    const note = (notes[milestone.id] || "").trim();
    const file = files[milestone.id];
    if (!note && !file) { setMessage("Add a progress note or evidence file before submitting."); return; }
    if (file && (file.size > 10 * 1024 * 1024 || !/^(application\/pdf|image\/(png|jpeg|webp))$/.test(file.type))) { setMessage("Choose a PDF, PNG, JPEG, or WebP file no larger than 10 MB."); return; }
    setBusy(milestone.id); setMessage("");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(null); setMessage("Sign in again before uploading evidence."); return; }
    let storagePath: string | null = null;
    if (file) {
      const name = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
      storagePath = `${user.id}/${milestone.project_id}/${milestone.id}/${crypto.randomUUID()}-${name}`;
      const { error } = await supabase.storage.from("evidence").upload(storagePath, file, { contentType: file.type, upsert: false });
      if (error) { setBusy(null); setMessage(error.message); return; }
    }
    const records = [];
    if (note) records.push({ project_id: milestone.project_id, milestone_id: milestone.id, submitted_by: user.id, kind: "note", title: "Milestone progress update", content: note });
    if (file && storagePath) records.push({ project_id: milestone.project_id, milestone_id: milestone.id, submitted_by: user.id, kind: file.type.startsWith("image/") ? "image" : "document", title: file.name, storage_path: storagePath });
    const { error: evidenceError } = await supabase.from("evidence").insert(records);
    if (evidenceError) {
      if (storagePath) await supabase.storage.from("evidence").remove([storagePath]);
      setBusy(null); setMessage(evidenceError.message); return;
    }
    const { data: updated, error: updateError } = await supabase.from("milestones").update({ status: "submitted" }).eq("id", milestone.id).select("id").maybeSingle();
    setBusy(null);
    if (updateError || !updated) { setMessage(`Evidence saved, but milestone status could not be changed: ${updateError?.message || "the milestone was not updated"}`); return; }
    setMessage("Evidence submitted for human review.");
    setFiles((current) => ({ ...current, [milestone.id]: null }));
    setNotes((current) => ({ ...current, [milestone.id]: "" }));
    await reload();
  }

  const pending = milestones.filter((milestone) => milestone.status === "submitted").length;
  return <div className="dashboardContent">
    <section className="dashboardWelcome"><div><span className="dashboardEyebrow">PROJECT ACCOUNTABILITY</span><h1>Milestones</h1><p>Submit progress notes and private evidence for reviewer verification.</p></div><Link href="/projects" className="dashboardPrimaryButton">Explore projects →</Link></section>
    <section className="milestoneSummary"><article className="milestoneStat"><span>Total milestones</span><strong>{String(milestones.length).padStart(2, "0")}</strong><small>Across your project submissions</small></article><article className="milestoneStat milestoneStatGold"><span>Awaiting review</span><strong>{String(pending).padStart(2, "0")}</strong><small>Evidence submitted</small></article><article className="milestoneStat milestoneStatCoral"><span>Projects</span><strong>{String(projects.length).padStart(2, "0")}</strong><small>Owned project records</small></article></section>
    {message && <p role="status">{message}</p>}{loading ? <p role="status">Loading milestones…</p> : !milestones.length ? <section className="dashboardPanel"><h2>No project milestones</h2><p>Submit a project with a delivery plan to add milestones.</p></section> : <div className="milestoneList">{milestones.map((milestone) => {
      const project = projects.find((item) => item.id === milestone.project_id);
      return <article className="milestoneCard" key={milestone.id}><div className="milestoneCardTop"><div className="milestoneNumber">{String(milestone.sequence).padStart(2, "0")}</div><div className="milestoneDetails"><span>{project?.title || "Project"}</span><h3>{milestone.title}</h3><p>{milestone.description}</p></div><span className="milestoneUpcoming">{milestone.status.replaceAll("_", " ")}</span></div><div className="milestoneMeta"><div><span>ALLOCATION</span><strong>{(Number(milestone.amount_lamports) / 1_000_000_000).toLocaleString()} SOL</strong></div></div>{["planned", "changes_requested"].includes(milestone.status) ? <div className="dashboardPanel"><label>Progress and outcome notes<textarea rows={3} value={notes[milestone.id] || ""} onChange={(event) => setNotes((current) => ({ ...current, [milestone.id]: event.target.value }))} /></label><label>Evidence file (PDF, PNG, JPEG, WebP; up to 10 MB)<input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" onChange={(event) => setFiles((current) => ({ ...current, [milestone.id]: event.target.files?.[0] || null }))} /></label><button className="dashboardPrimaryButton" type="button" disabled={busy === milestone.id} onClick={() => void submitEvidence(milestone)}>{busy === milestone.id ? "Submitting…" : "Submit milestone evidence"}</button></div> : <p>Evidence has been submitted. A reviewer must examine it before approval.</p>}</article>;
    })}</div>}
    <footer className="dashboardFooter"><span>© 2026 Verita. Funding with purpose.</span><Link href="/about">About Verita</Link></footer>
  </div>;
}
