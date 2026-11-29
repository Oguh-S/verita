import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../_shared";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const context = await requireAdmin(request);
  if ("error" in context) return context.error;
  const [profileResult, projectResult, contributionResult, decisionResult, milestoneResult] = await Promise.all([
    context.trusted.from("profiles").select("id,full_name,role,wallet_address,created_at"),
    context.trusted.from("projects").select("id,title,category,status,funding_goal_lamports,creator_id,created_at"),
    context.trusted.from("contributions").select("project_id,amount_lamports,verified_at,created_at"),
    context.trusted.from("reviewer_decisions").select("reviewer_id,milestone_id,decision,created_at"),
    context.trusted.from("milestones").select("project_id,title,amount_lamports,status,release_signature,created_at").eq("status", "released"),
  ]);
  if (profileResult.error || projectResult.error || contributionResult.error || decisionResult.error || milestoneResult.error) {
    return NextResponse.json({ error: "Platform activity could not be loaded." }, { status: 500 });
  }

  const profiles = profileResult.data || [];
  const projects = projectResult.data || [];
  const contributions = contributionResult.data || [];
  const decisions = decisionResult.data || [];
  const releases = milestoneResult.data || [];
  const profileById = new Map(profiles.map((item) => [item.id, item]));
  const projectById = new Map(projects.map((item) => [item.id, item]));
  const raisedByProject = new Map<string, number>();
  let verifiedLamports = 0;
  for (const item of contributions) {
    if (!item.verified_at) continue;
    const amount = Number(item.amount_lamports);
    verifiedLamports += amount;
    raisedByProject.set(item.project_id, (raisedByProject.get(item.project_id) || 0) + amount);
  }
  const pendingCount = projects.filter((item) => item.status === "under_review" || item.status === "changes_requested").length;
  const stats = { users: profiles.length, projects: projects.length, pendingReviews: pendingCount, verifiedSol: verifiedLamports / 1_000_000_000 };
  const recentProjects = [...projects].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6).map((item) => ({
    id: item.id, title: item.title, creator: profileById.get(item.creator_id)?.full_name || "Creator",
    category: item.category, raisedLamports: raisedByProject.get(item.id) || 0,
    goalLamports: Number(item.funding_goal_lamports), status: item.status, createdAt: item.created_at,
  }));
  const reviewers = profiles.filter((item) => item.role === "reviewer").map((item) => ({
    id: item.id, name: item.full_name || "Reviewer", wallet: item.wallet_address,
    assignments: decisions.filter((decision) => decision.reviewer_id === item.id).length,
  }));
  const activity = [
    ...projects.map((item) => ({ at: item.created_at, title: "Project submitted: " + item.title, detail: item.status.replaceAll("_", " "), amount: "" })),
    ...contributions.filter((item) => item.verified_at).map((item) => ({
      at: item.created_at, title: "Contribution verified", detail: projectById.get(item.project_id)?.title || "Project",
      amount: (Number(item.amount_lamports) / 1_000_000_000).toLocaleString() + " SOL",
    })),
    ...releases.filter((item) => item.release_signature).map((item) => ({
      at: item.created_at, title: "Milestone funds released", detail: projectById.get(item.project_id)?.title || "Project",
      amount: (Number(item.amount_lamports) / 1_000_000_000).toLocaleString() + " SOL",
    })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);

  return NextResponse.json({ stats, recentProjects, reviewers, activity }, { headers: { "Cache-Control": "no-store" } });
}
