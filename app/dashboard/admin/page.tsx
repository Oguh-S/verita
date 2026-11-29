"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Overview = {
  stats: { users: number; projects: number; pendingReviews: number; verifiedSol: number };
  recentProjects: Array<{ id: string; title: string; creator: string; raisedLamports: number; goalLamports: number; status: string }>;
  reviewers: Array<{ id: string; name: string; wallet: string | null; assignments: number }>;
  activity: Array<{ at: string; title: string; detail: string; amount: string }>;
};
const sol = (lamports: number) => (lamports / 1_000_000_000).toLocaleString(undefined, { maximumFractionDigits: 4 }) + " SOL";

export default function AdminDashboardPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { session } } = await supabase?.auth.getSession() || { data: { session: null } };
      if (!session) { setMessage("Sign in as an administrator to view platform activity."); return; }
      const response = await fetch("/api/admin/overview", { headers: { Authorization: "Bearer " + session.access_token }, cache: "no-store" });
      const result = await response.json();
      if (!active) return;
      if (!response.ok) setMessage(result.error || "Platform activity could not be loaded.");
      else setData(result as Overview);
    }
    void load();
    return () => { active = false; };
  }, []);

  if (message) return <div className="dashboardContent"><p role="alert">{message}</p></div>;
  if (!data) return <div className="dashboardContent" role="status">Loading platform activity…</div>;
  const stats = [
    { label: "Registered users", value: String(data.stats.users), note: "Active platform accounts", color: "statLime", icon: "♙" },
    { label: "Total projects", value: String(data.stats.projects), note: "Project records", color: "statGold", icon: "▣" },
    { label: "Pending reviews", value: String(data.stats.pendingReviews), note: "Awaiting human review", color: "statCoral", icon: "◷" },
    { label: "Funds tracked", value: sol(data.stats.verifiedSol * 1_000_000_000), note: "Verified contributions", color: "statNavy", icon: "↗" },
  ];
  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome"><div><span className="dashboardEyebrow">PLATFORM CONTROL CENTRE</span><h1>Administrator Workspace</h1><p>Monitor platform activity, oversee projects and maintain accountability across Verita.</p></div><Link href="/dashboard/reviews" className="dashboardPrimaryButton">View pending reviews <span>→</span></Link></section>
      <section className="dashboardStats">{stats.map((item) => <article className={"dashboardStatCard " + item.color} key={item.label}><div className="statIcon">{item.icon}</div><span>{item.label}</span><strong>{item.value}</strong><small>{item.note}</small></article>)}</section>
      <section className="dashboardGrid">
        <div className="dashboardPanel activityPanel"><div className="dashboardPanelHeading"><div><span className="dashboardEyebrow">PLATFORM MONITORING</span><h2>Recent platform activity</h2></div></div>
          <div className="activityList">{data.activity.length ? data.activity.map((item, index) => <div className="activityItem" key={item.at + index}><div className="activityIcon activityGreen">✓</div><div className="activityDetails"><strong>{item.title}</strong><p>{item.detail}</p><small>{new Date(item.at).toLocaleString()}</small></div><span className="activityAmount">{item.amount}</span></div>) : <p>No activity recorded yet.</p>}</div>
        </div>
        <div className="dashboardPanel impactPanel"><span className="dashboardEyebrow">PLATFORM INTEGRITY</span><h2>Transparency builds lasting trust.</h2><p>Keep track of project submissions, reviewer activity and funding operations across the platform.</p><Link href="/transparency" className="impactButton">View transparency <span>→</span></Link><div className="impactDecoration">V.</div></div>
      </section>
      <section className="dashboardPanel adminManagementPanel"><div className="dashboardPanelHeading"><div><span className="dashboardEyebrow">PROJECT OVERSIGHT</span><h2>All platform projects</h2></div><Link href="/dashboard/admin/projects">View project directory →</Link></div>
        <div className="adminTableWrapper"><table className="adminManagementTable"><thead><tr><th>Project</th><th>Creator</th><th>Funding</th><th>Status</th><th>Action</th></tr></thead><tbody>{data.recentProjects.length ? data.recentProjects.map((project) => <tr key={project.id}><td><strong>{project.title}</strong></td><td>{project.creator}</td><td>{sol(project.raisedLamports)} / {sol(project.goalLamports)}</td><td><span className="adminStatus">{project.status.replaceAll("_", " ")}</span></td><td><Link href={"/projects/" + project.id}>View</Link></td></tr>) : <tr><td colSpan={5} className="adminEmptyState">No project records yet.</td></tr>}</tbody></table></div>
      </section>
      <section className="dashboardPanel adminManagementPanel"><div className="dashboardPanelHeading"><div><span className="dashboardEyebrow">REVIEWER OVERSIGHT</span><h2>Assigned reviewers</h2></div><Link href="/dashboard/admin/reviewers">Manage reviewers →</Link></div>
        <div className="adminReviewerList">{data.reviewers.length ? data.reviewers.map((reviewer) => <div className="adminReviewerItem" key={reviewer.id}><div className="adminReviewerAvatar">{reviewer.name.charAt(0)}</div><div className="adminReviewerInfo"><strong>{reviewer.name}</strong><small>{reviewer.wallet || "Wallet not connected"}</small></div><span>{reviewer.assignments} decisions</span><span className="adminStatus">{reviewer.wallet ? "Active" : "Needs wallet"}</span></div>) : <p>No reviewer accounts are registered.</p>}</div>
      </section>
      <footer className="dashboardFooter"><span>© 2026 Verita. Funding with purpose.</span><Link href="/about">About Verita</Link></footer>
    </div>
  );
}
