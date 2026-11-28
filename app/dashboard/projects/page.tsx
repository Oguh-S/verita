"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AssessmentRunner from "./assessment-runner";
import EvidenceList from "./evidence-list";
import EscrowSetupButton from "./escrow-setup-button";
import { supabase } from "@/lib/supabase";

type Project = {
  id: string;
  title: string;
  category: string;
  short_description: string;
  image_url: string | null;
  funding_goal_lamports: number;
  status: string;
  created_at: string;
  on_chain_address: string | null;
  recipient_wallet: string;
};

const sol = (lamports: number) => `${(lamports / 1_000_000_000).toLocaleString(undefined, { maximumFractionDigits: 4 })} SOL`;

export default function MyProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [raisedByProject, setRaisedByProject] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) {
        setMessage("Supabase is not configured in this environment.");
        setLoading(false);
        return;
      }
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        setMessage("Sign in to view your projects.");
        setLoading(false);
        return;
      }
      const { data, error } = await supabase.from("projects")
        .select("id,title,category,short_description,image_url,funding_goal_lamports,status,created_at,on_chain_address,recipient_wallet")
        .eq("creator_id", user.id)
        .order("created_at", { ascending: false });
      if (!active) return;
      if (error) {
        setMessage(error.message);
        setLoading(false);
        return;
      }
      const rows = (data || []) as Project[];
      setProjects(rows);
      if (rows.length) {
        const { data: contributions } = await supabase.from("contributions")
          .select("project_id,amount_lamports,verified_at")
          .in("project_id", rows.map((project) => project.id))
          .not("verified_at", "is", null);
        if (active && contributions) {
          const totals: Record<string, number> = {};
          for (const item of contributions) totals[item.project_id] = (totals[item.project_id] || 0) + Number(item.amount_lamports);
          setRaisedByProject(totals);
        }
      }
      if (active) setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, []);

  const totalRaised = Object.values(raisedByProject).reduce((sum, amount) => sum + amount, 0);
  const fundraising = projects.filter((project) => project.status === "funding").length;

  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome">
        <div><span className="dashboardEyebrow">YOUR INITIATIVES</span><h1>My Projects</h1><p>Manage your initiatives and follow independently verified contributions.</p></div>
        <Link href="/dashboard/projects/new" className="dashboardPrimaryButton">+ Submit a project</Link>
      </section>
      <section className="myProjectSummary">
        <div><span>Total projects</span><strong>{String(projects.length).padStart(2, "0")}</strong></div>
        <div><span>Currently fundraising</span><strong>{String(fundraising).padStart(2, "0")}</strong></div>
        <div><span>Verified funds raised</span><strong>{sol(totalRaised)}</strong></div>
      </section>
      <section className="myProjectsSection">
        <div className="myProjectsHeading"><div><h2>Your initiatives</h2><p>Project records and on-chain verified funding.</p></div><span className="projectCount">{projects.length} PROJECTS</span></div>
        {loading ? <p role="status">Loading your projects…</p> : message ? <p role="status">{message}</p> : projects.length === 0 ? <p>You have not submitted a project yet.</p> : (
          <div className="myProjectList">{projects.map((project) => {
            const raised = raisedByProject[project.id] || 0;
            const goal = Number(project.funding_goal_lamports);
            const percent = goal > 0 ? Math.min(raised / goal * 100, 100) : 0;
            return <article className="myProjectCard" key={project.id}>
              <div className="myProjectImage" style={{ backgroundImage: `url(${project.image_url || "https://images.unsplash.com/photo-1538300342682-cf57afb97285?auto=format&fit=crop&w=700&q=80"})` }} />
              <div className="myProjectDetails">
                <div className="myProjectTop"><span className="myProjectCategory">{project.category}</span><span className="myProjectStatus projectStatusActive"><span />{project.status.replaceAll("_", " ")}</span></div>
                <h3>{project.title}</h3><p>{project.short_description}</p>
                <div className="myProjectProgress"><div className="myProjectProgressLabels"><strong>{sol(raised)} verified</strong><span>Goal: {sol(goal)}</span></div><div className="myProjectProgressBar"><span style={{ width: `${percent}%` }} /></div><small>{percent.toFixed(1)}% of funding goal, based on verified records</small></div>
                <div className="myProjectActions"><Link href={`/projects/${project.id}`}>View project details →</Link><span>Submitted {new Date(project.created_at).toLocaleDateString()}</span></div>
                {["under_review", "draft", "changes_requested"].includes(project.status) ? <AssessmentRunner projectId={project.id} /> : null}
                {project.status === "approved" && !project.on_chain_address ? <EscrowSetupButton projectId={project.id} goalLamports={goal} recipientWallet={project.recipient_wallet} /> : null}
                <EvidenceList projectId={project.id} />
              </div>
            </article>;
          })}</div>
        )}
      </section>
      <footer className="dashboardFooter"><span>© 2026 Verita. Funding with purpose.</span><Link href="/about">About Verita</Link></footer>
    </div>
  );
}
