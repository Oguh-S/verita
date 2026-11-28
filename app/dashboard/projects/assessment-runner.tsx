"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Source = { url?: string; title?: string };
type Report = {
  summary?: string;
  demo_only?: boolean;
  organization_background?: string;
  evidence_supporting_proposal?: string[];
  missing_information?: string[];
  potential_inconsistencies?: string[];
  risk_indicators?: string[];
  reviewer_questions?: string[];
  risk_level?: "low" | "medium" | "high";
  recommendation?: string;
  findings?: Array<{ title?: string; detail?: string; status?: string }>;
};
type Assessment = {
  id: string;
  created_at: string;
  status: string;
  report: Report | null;
  supporting_sources: Source[] | null;
};

export default function AssessmentRunner({ projectId }: { projectId: string }) {
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function loadLatest() {
    if (!supabase) return;
    const { data, error } = await supabase.from("assessments")
      .select("id,created_at,status,report,supporting_sources")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) {
      setMessage("Assessment history is unavailable. Apply the latest Supabase migration if this is a new setup.");
      return;
    }
    setAssessment(data as Assessment | null);
  }

  useEffect(() => { void loadLatest(); }, [projectId]);

  async function runAssessment() {
    if (!supabase || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error || !session?.access_token) throw new Error("Sign in again to request an assessment.");
      const response = await fetch("/api/assessments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ projectId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Assessment could not be completed.");
      await loadLatest();
      setMessage(result.demoFallback ? "Live AI providers were unavailable. A clearly labeled sample report was saved for demonstration only." : "Assessment saved. Treat its findings as prompts for human review.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Assessment could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  const report = assessment?.report;
  return (
    <section className="dashboardPanel" aria-label="AI project assessment">
      <div className="dashboardPanelHeading">
        <div><span className="dashboardEyebrow">ADVISORY REVIEW</span><h2>AI assessment</h2></div>
        <button className="dashboardSecondaryButton" type="button" onClick={runAssessment} disabled={busy}>
          {busy ? "Assessing…" : "Run assessment"}
        </button>
      </div>
      {report ? (
        <div>
          {report.demo_only && <p role="note"><strong>DEMO SAMPLE — NOT GENERATED FROM THIS PROJECT</strong></p>}
          <p><strong>Risk level:</strong> {report.risk_level || "Not stated"}</p>
          <p>{report.summary || "No summary was returned."}</p>
          {report.organization_background && <p><strong>Organization background:</strong> {report.organization_background}</p>}
          {report.evidence_supporting_proposal?.length ? <p><strong>Evidence supporting proposal:</strong> {report.evidence_supporting_proposal.join("; ")}</p> : null}
          {report.missing_information?.length ? <p><strong>Missing information:</strong> {report.missing_information.join("; ")}</p> : null}
          {report.potential_inconsistencies?.length ? <p><strong>Potential inconsistencies:</strong> {report.potential_inconsistencies.join("; ")}</p> : null}
          {report.risk_indicators?.length ? <p><strong>Risk indicators:</strong> {report.risk_indicators.join("; ")}</p> : null}
          {report.reviewer_questions?.length ? <p><strong>Questions for reviewers:</strong> {report.reviewer_questions.join("; ")}</p> : null}
          {report.recommendation && <p><strong>Reviewer prompt:</strong> {report.recommendation}</p>}
          {report.findings?.map((finding, index) => (
            <p key={`${finding.title || "finding"}-${index}`}><strong>{finding.title || "Finding"}:</strong> {finding.detail || finding.status}</p>
          ))}
          {!!assessment.supporting_sources?.length && (
            <div><strong>Sources assessed</strong><ul>{assessment.supporting_sources.map((source, index) => (
              <li key={`${source.url}-${index}`}><a href={source.url} target="_blank" rel="noreferrer">{source.title || source.url}</a></li>
            ))}</ul></div>
          )}
          <small>Saved {new Date(assessment.created_at).toLocaleString()}. AI results are advisory; reviewers make the decision.</small>
        </div>
      ) : <p>{message || "No saved assessment yet."}</p>}
      {message && report && <p role="status">{message}</p>}
    </section>
  );
}
