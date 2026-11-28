"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Assessment = {
  id: string;
  created_at: string;
  status: string;
  report: { demo_only?: boolean; summary?: string; risk_level?: string; recommendation?: string; findings?: Array<{ title?: string; detail?: string }> } | null;
  supporting_sources: Array<{ title?: string; url?: string }> | null;
  project: { id: string; title: string; category: string; status: string } | null;
};

export default function AssessmentsPage() {
  const [rows, setRows] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { setMessage("Supabase is not configured."); setLoading(false); return; }
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) { setMessage("Sign in to view assessment reports."); setLoading(false); return; }
      const { data, error } = await supabase.from("assessments")
        .select("id,created_at,status,report,supporting_sources,project:projects!assessments_project_id_fkey(id,title,category,status)")
        .order("created_at", { ascending: false })
        .limit(100);
      if (!active) return;
      if (error) setMessage(error.message);
      else setRows((data || []) as unknown as Assessment[]);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, []);

  return <div className="dashboardContent">
    <section className="dashboardWelcome"><div><span className="dashboardEyebrow">AI-ASSISTED DUE DILIGENCE</span><h1>Assessment reports</h1><p>Review saved findings and their source material. Reports support human judgement and never make approval decisions.</p></div><Link href="/dashboard/projects" className="dashboardPrimaryButton">Open my projects</Link></section>
    {loading ? <p role="status">Loading reports…</p> : message ? <p role="alert">{message}</p> : rows.length === 0 ? <section className="dashboardPanel"><h2>No saved reports</h2><p>Creators can run an assessment from a project in My Projects after server API keys are configured.</p></section> : <div className="reviewProjectList">{rows.map((row) => <article className="reviewProjectCard" key={row.id}><div className="reviewProjectTop"><span className="reviewCategory">{row.project?.category || "Project"}</span><span className="reviewStatus reviewPending">{row.status}</span></div><h2>{row.project?.title || "Project no longer available"}</h2><p className="reviewDescription">{row.report?.summary || (row.status === "failed" ? "The provider could not produce a report." : "Assessment is being processed.")}</p>{row.report && <><p><strong>Risk level:</strong> {row.report.risk_level || "Not stated"}</p><p><strong>Recommendation for reviewers:</strong> {row.report.recommendation || "No recommendation returned."}</p>{row.report.findings?.map((finding, index) => <p key={index}><strong>{finding.title || "Finding"}:</strong> {finding.detail}</p>)}</>}{!!row.supporting_sources?.length && <div><strong>Supporting sources</strong><ul>{row.supporting_sources.map((source, index) => <li key={index}><a href={source.url} target="_blank" rel="noreferrer">{source.title || source.url}</a></li>)}</ul></div>}<div className="reviewProjectActions"><span>{new Date(row.created_at).toLocaleString()}</span>{row.project && <Link className="reviewActionSecondary" href={`/dashboard/reviews/${row.project.id}?from=assessments`}>Open human review</Link>}</div></article>)}</div>}
    <section className="reviewPrinciple"><div><span>HUMAN REVIEW REQUIRED</span><h2>AI findings are leads to examine, not evidence of legitimacy or fraud.</h2></div><p>Open the cited sources, verify key claims independently, and record a human decision in the review workspace.</p></section>
    <footer className="dashboardFooter">© 2026 Verita. Building trust through transparency.</footer>
  </div>;
}
