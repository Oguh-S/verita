"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useDashboardRole } from "./role-context";
import { supabase } from "@/lib/supabase";

type Stat = { label: string; value: string; note: string; color: string; icon: string };
const roleCopy = {
  creator: { eyebrow: "YOUR PROJECTS", description: "Track your proposals, verified funding and milestone progress.", action: "Create a project", actionLink: "/dashboard/projects/new", panel: "Keep your project moving forward.", panelText: "Submit evidence and follow funding and milestone activity from your workspace.", panelButton: "Manage projects", panelLink: "/dashboard/projects", activity: "Your project activity" },
  donor: { eyebrow: "YOUR COMMUNITY IMPACT", description: "Follow the projects you support and your verified Devnet contributions.", action: "Explore projects", actionLink: "/projects", panel: "Your support can change a community.", panelText: "Discover initiatives and follow how your contributions make an impact.", panelButton: "Discover projects", panelLink: "/projects", activity: "Your contribution activity" },
  reviewer: { eyebrow: "REVIEW WORKSPACE", description: "Review project proposals, evidence and milestone approvals.", action: "Open review queue", actionLink: "/dashboard/reviews", panel: "Every review strengthens accountability.", panelText: "AI supports the process. Human reviewers make the decisions.", panelButton: "Review projects", panelLink: "/dashboard/reviews", activity: "Your review activity" },
  admin: { eyebrow: "PLATFORM MANAGEMENT", description: "Monitor Verita accounts, submissions and transparent funding activity.", action: "Manage projects", actionLink: "/dashboard/admin/projects", panel: "Maintain trust across the platform.", panelText: "Monitor platform activity and review operations.", panelButton: "Platform projects", panelLink: "/dashboard/admin/projects", activity: "Platform activity" },
};
const roleNames = { creator: "Project Creator", donor: "Community Donor", reviewer: "Project Reviewer", admin: "Administrator" };
const palette = ["statLime", "statGold", "statCoral", "statNavy"];
const symbols = ["▣", "↗", "◷", "✓"];

function formatSol(lamports: bigint) {
  return (Number(lamports) / 1_000_000_000).toLocaleString(undefined, { maximumFractionDigits: 3 }) + " SOL";
}
function stat(label: string, value: string, note: string, index: number): Stat {
  return { label, value, note, color: palette[index % palette.length], icon: symbols[index % symbols.length] };
}

export default function DashboardPage() {
  const { role, displayName } = useDashboardRole();
  const copy = roleCopy[role];
  const [stats, setStats] = useState<Stat[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function loadStats() {
      if (!supabase) { setMessage("Connect Supabase to load your live dashboard."); setLoading(false); return; }
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) { setMessage("Sign in to load your dashboard."); setLoading(false); return; }
      const next: Stat[] = [];
      if (role === "creator") {
        const { data: projects, error } = await supabase.from("projects").select("id").eq("creator_id", user.id);
        if (error) setMessage(error.message);
        const ids = (projects || []).map((project) => project.id);
        let milestones: { id: string; status: string }[] = [];
        let contributions: { amount_lamports: number | string }[] = [];
        if (ids.length) {
          const [milestoneResult, contributionResult] = await Promise.all([
            supabase.from("milestones").select("id,status").in("project_id", ids),
            supabase.from("contributions").select("amount_lamports").in("project_id", ids),
          ]);
          milestones = (milestoneResult.data || []) as typeof milestones;
          contributions = (contributionResult.data || []) as typeof contributions;
        }
        const raised = contributions.reduce((sum, item) => sum + BigInt(String(item.amount_lamports)), BigInt(0));
        next.push(stat("My projects", String(ids.length), "Projects in your account", 0), stat("Funding raised", formatSol(raised), "Verified project contributions", 1), stat("Active milestones", String(milestones.filter((item) => item.status !== "released").length), "Not yet released", 2), stat("Released milestones", String(milestones.filter((item) => item.status === "released").length), "Funds released on Devnet", 3));
      } else if (role === "donor") {
        const { data, error } = await supabase.from("contributions").select("project_id,amount_lamports,verified_at").eq("contributor_id", user.id);
        if (error) setMessage(error.message);
        const rows = (data || []) as { project_id: string; amount_lamports: number | string; verified_at: string | null }[];
        const total = rows.reduce((sum, item) => sum + BigInt(String(item.amount_lamports)), BigInt(0));
        const projectIds = new Set(rows.map((item) => item.project_id));
        next.push(stat("Projects supported", String(projectIds.size), "Projects you contributed to", 0), stat("Total contributions", formatSol(total), "Recorded on Devnet", 1), stat("Verified receipts", String(rows.filter((item) => Boolean(item.verified_at)).length), "Confirmed transactions", 2), stat("Contribution records", String(rows.length), "Your funding history", 3));
      } else if (role === "reviewer") {
        const [projectResult, decisionResult, milestoneResult] = await Promise.all([
          supabase.from("projects").select("id,status").in("status", ["under_review", "changes_requested"]),
          supabase.from("reviewer_decisions").select("id").eq("reviewer_id", user.id),
          supabase.from("milestones").select("id").eq("status", "submitted"),
        ]);
        if (projectResult.error) setMessage(projectResult.error.message);
        next.push(stat("Open review queue", String(projectResult.data?.length || 0), "Submissions awaiting review", 0), stat("Projects needing changes", String(projectResult.data?.filter((item) => item.status === "changes_requested").length || 0), "Updated submissions", 1), stat("Milestones to verify", String(milestoneResult.data?.length || 0), "Evidence awaiting review", 2), stat("Your decisions", String(decisionResult.data?.length || 0), "Reviews saved by you", 3));
      } else {
        const [profiles, projects, reviewQueue, contributions] = await Promise.all([
          supabase.from("profiles").select("id", { count: "exact", head: true }),
          supabase.from("projects").select("id", { count: "exact", head: true }),
          supabase.from("projects").select("id", { count: "exact", head: true }).in("status", ["under_review", "changes_requested"]),
          supabase.from("contributions").select("amount_lamports"),
        ]);
        if (profiles.error || projects.error || reviewQueue.error || contributions.error) setMessage("Some platform totals could not be loaded. Check your admin access.");
        const total = (contributions.data || []).reduce((sum, item) => sum + BigInt(String(item.amount_lamports)), BigInt(0));
        next.push(stat("Registered users", String(profiles.count || 0), "Accounts on Verita", 0), stat("Projects", String(projects.count || 0), "All submissions", 1), stat("Pending reviews", String(reviewQueue.count || 0), "Awaiting a decision", 2), stat("Funds tracked", formatSol(total), "Verified Devnet contributions", 3));
      }
      if (active) { setStats(next); setLoading(false); }
    }
    void loadStats();
    return () => { active = false; };
  }, [role]);

  const greetingName = displayName.trim().split(/\s+/)[0] || roleNames[role];

  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome"><div><span className="dashboardEyebrow">{copy.eyebrow}</span><h1>Welcome, {greetingName}</h1><p>{copy.description}</p></div><Link href={copy.actionLink} className="dashboardPrimaryButton">{copy.action} <span>→</span></Link></section>
      <section className="dashboardStats">{loading ? <p role="status">Loading your live account totals...</p> : stats.map((item) => <article className={"dashboardStatCard " + item.color} key={item.label}><div className="statIcon">{item.icon}</div><span>{item.label}</span><strong>{item.value}</strong><small>{item.note}</small></article>)}</section>
      {message && <p className="dashboardDataMessage" role="status">{message}</p>}
      <section className="dashboardGrid">
        <div className="dashboardPanel activityPanel"><div className="dashboardPanelHeading"><div><span className="dashboardEyebrow">LIVE ACCOUNT</span><h2>{copy.activity}</h2></div><Link href={copy.actionLink}>View workspace →</Link></div><div className="dashboardEmptyActivity"><span>◎</span><div><strong>Your dashboard is personalized to your account.</strong><p>Recent records appear here as you submit projects, contribute or review evidence.</p></div></div></div>
        <div className="dashboardPanel impactPanel"><span className="dashboardEyebrow">VERITA COMMUNITY</span><h2>{copy.panel}</h2><p>{copy.panelText}</p><Link href={copy.panelLink} className="impactButton">{copy.panelButton} <span>→</span></Link><div className="impactDecoration">V.</div></div>
      </section>
      <footer className="dashboardFooter"><span>© 2026 Verita. Funding with purpose.</span><Link href="/about">About Verita</Link></footer>
    </div>
  );
}
