import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../_shared";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const context = await requireAdmin(request);
  if ("error" in context) return context.error;
  const { data, error } = await context.trusted.from("projects")
    .select("id,title,category,status,funding_goal_lamports,creator_id,created_at,contributions(amount_lamports,verified_at)")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Project records could not be loaded." }, { status: 500 });
  const creatorIds = [...new Set((data || []).map((item) => item.creator_id))];
  const { data: creators } = creatorIds.length
    ? await context.trusted.from("profiles").select("id,full_name").in("id", creatorIds)
    : { data: [] };
  const names = new Map((creators || []).map((item) => [item.id, item.full_name || "Creator"]));
  const projects = (data || []).map((item) => {
    const raised = (item.contributions || []).filter((row) => row.verified_at)
      .reduce((sum, row) => sum + Number(row.amount_lamports), 0);
    return { id: item.id, title: item.title, category: item.category, status: item.status,
      creator: names.get(item.creator_id) || "Creator", raisedLamports: raised,
      goalLamports: Number(item.funding_goal_lamports), createdAt: item.created_at };
  });
  return NextResponse.json({ projects }, { headers: { "Cache-Control": "no-store" } });
}
