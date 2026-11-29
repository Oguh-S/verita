"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Project = { id: string; title: string; creator: string; category: string; status: string; raisedLamports: number; goalLamports: number; createdAt: string };
const sol = (lamports: number) => (lamports / 1_000_000_000).toLocaleString(undefined, { maximumFractionDigits: 4 }) + " SOL";

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { session } } = await supabase?.auth.getSession() || { data: { session: null } };
      if (!session) { setMessage("Sign in as an administrator to view projects."); return; }
      const response = await fetch("/api/admin/projects", { headers: { Authorization: "Bearer " + session.access_token }, cache: "no-store" });
      const result = await response.json();
      if (!active) return;
      if (!response.ok) setMessage(result.error || "Projects could not be loaded.");
      else setProjects(result.projects || []);
    }
    void load();
    return () => { active = false; };
  }, []);
  const statuses = ["All", ...new Set(projects.map((project) => project.status))];
  const filtered = useMemo(() => projects.filter((project) => {
    const matches = (project.title + " " + project.creator).toLowerCase().includes(search.toLowerCase());
    return matches && (statusFilter === "All" || project.status === statusFilter);
  }), [projects, search, statusFilter]);
  const activeCount = projects.filter((project) => project.status === "funding").length;
  const pendingCount = projects.filter((project) => project.status === "under_review" || project.status === "changes_requested").length;
  const completeCount = projects.filter((project) => project.status === "completed").length;
  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome"><div><span className="dashboardEyebrow">PLATFORM MANAGEMENT</span><h1>Platform Projects</h1><p>Oversee submissions, funding activity and project approvals across Verita.</p></div></section>
      <section className="dashboardStats">
        <article className="dashboardStatCard statLime"><div className="statIcon">▣</div><span>Total projects</span><strong>{projects.length}</strong><small>All project records</small></article>
        <article className="dashboardStatCard statGold"><div className="statIcon">↗</div><span>Active projects</span><strong>{activeCount}</strong><small>Currently fundraising</small></article>
        <article className="dashboardStatCard statCoral"><div className="statIcon">◷</div><span>Pending review</span><strong>{pendingCount}</strong><small>Awaiting a decision</small></article>
        <article className="dashboardStatCard statNavy"><div className="statIcon">✓</div><span>Completed projects</span><strong>{completeCount}</strong><small>Marked complete</small></article>
      </section>
      <section className="dashboardPanel adminManagementPanel">
        <div className="dashboardPanelHeading"><div><span className="dashboardEyebrow">PROJECT DIRECTORY</span><h2>All platform projects</h2></div><span className="adminUserCount">{filtered.length} of {projects.length} projects</span></div>
        <div className="adminProjectFilters"><input type="search" placeholder="Search by project or creator..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search projects" /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter projects"><option value="All">All statuses</option>{statuses.slice(1).map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select></div>
        {message && <p role="alert">{message}</p>}
        <div className="adminTableWrapper"><table className="adminManagementTable"><thead><tr><th>Project</th><th>Category</th><th>Funding</th><th>Status</th><th>Action</th></tr></thead><tbody>{filtered.length ? filtered.map((project) => <tr key={project.id}><td><div className="adminUserIdentity"><strong>{project.title}</strong><small>{project.creator}</small></div></td><td>{project.category}</td><td><strong>{sol(project.raisedLamports)}</strong><small> / {sol(project.goalLamports)}</small></td><td><span className="adminStatus">{project.status.replaceAll("_", " ")}</span></td><td><Link href={"/projects/" + project.id}>View</Link></td></tr>) : <tr><td colSpan={5} className="adminEmptyState">{message ? "Project records are unavailable." : "No projects match your search or filter."}</td></tr>}</tbody></table></div>
      </section>
      <section className="dashboardPanel adminReviewerNotice"><span className="dashboardEyebrow">ADMINISTRATOR RESPONSIBILITY</span><h2>Oversight without compromising transparency.</h2><p>Administrators monitor project activity and platform compliance. Milestone fund releases remain governed by the authorised reviewer approval process and Solana smart contract rules.</p><Link href="/transparency">Explore public transparency records →</Link></section>
    </div>
  );
}
