"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type ReviewProject = { id: string; title: string; category: string; short_description: string; status: string; creator?: { full_name: string | null } | null; created_at: string };

export default function ReviewProjectsPage() {
  const [projects, setProjects] = useState<ReviewProject[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { setMessage("Supabase is not configured."); setLoading(false); return; }
      const { data, error } = await supabase.from("projects")
        .select("id,title,category,short_description,status,created_at,creator:profiles!projects_creator_id_fkey(full_name)")
        .in("status", ["under_review", "changes_requested"])
        .order("created_at", { ascending: true });
      if (!active) return;
      if (error) setMessage(error.message);
      else setProjects((data || []) as unknown as ReviewProject[]);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => projects.filter((project) => {
    const term = search.toLowerCase();
    const matchesText = `${project.title} ${project.category} ${project.creator?.full_name || ""}`.toLowerCase().includes(term);
    return matchesText && (statusFilter === "All" || project.status === statusFilter);
  }), [projects, search, statusFilter]);

  return <div className="dashboardContent">
    <section className="reviewWelcome"><div className="reviewWelcomeContent"><p className="eyebrow">HUMAN REVIEW WORKSPACE</p><h1>Review Projects</h1><p className="reviewWelcomeDescription">Inspect current submissions, saved AI reports, milestones, and private evidence before recording a human decision.</p></div></section>
    <section className="reviewStats"><article className="reviewStat reviewStatLime"><span>Awaiting review</span><strong>{String(projects.filter((project) => project.status === "under_review").length).padStart(2, "0")}</strong><small>Live Supabase submissions</small></article><article className="reviewStat reviewStatGold"><span>Changes requested</span><strong>{String(projects.filter((project) => project.status === "changes_requested").length).padStart(2, "0")}</strong><small>Updated creator submissions</small></article><article className="reviewStat reviewStatNavy"><span>Queue results</span><strong>{String(filtered.length).padStart(2, "0")}</strong><small>Matching current filters</small></article></section>
    <section className="reviewSection"><div className="reviewSectionHeading"><div><h2>Project submissions</h2><p>Records are loaded from the protected review queue.</p></div><span className="reviewDemoLabel">LIVE DATA</span></div>
      <div className="adminProjectFilters"><input type="search" placeholder="Search by project or creator..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search review projects"/><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter projects by status"><option value="All">All statuses</option><option value="under_review">Awaiting review</option><option value="changes_requested">Changes requested</option></select></div>
      {loading ? <p role="status">Loading submissions…</p> : message ? <p role="alert">{message}</p> : filtered.length ? <div className="reviewProjectList">{filtered.map((project) => <article className="reviewProjectCard" key={project.id}><div className="reviewProjectTop"><span className="reviewCategory">{project.category}</span><span className="reviewStatus reviewPending">{project.status.replaceAll("_", " ")}</span></div><h3>{project.title}</h3><p className="reviewDescription">{project.short_description}</p><div className="reviewProjectMeta"><span>Submitted by: {project.creator?.full_name || "Creator"}</span><span>{new Date(project.created_at).toLocaleDateString()}</span></div><div className="reviewProjectActions"><Link href={`/projects/${project.id}`} className="reviewActionPrimary">View public details</Link><Link href={`/dashboard/reviews/${project.id}`} className="reviewActionSecondary">Review submission</Link></div></article>)}</div> : <div className="adminEmptyState">No live submissions match this queue.</div>}
    </section>
    <section className="reviewPrinciple"><div><span>OUR REVIEW PRINCIPLE</span><h2>AI supports the process. Humans make the decision.</h2></div><p>Review decisions are saved to Supabase. Funding eligibility and milestone releases remain enforced by the Solana program.</p></section>
    <footer className="dashboardFooter">© 2026 Verita. Building trust through transparency.</footer>
  </div>;
}
