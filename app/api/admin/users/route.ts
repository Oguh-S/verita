import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../_shared";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const context = await requireAdmin(request);
  if ("error" in context) return context.error;
  const [{ data: profiles, error }, { data: userList, error: usersError }] = await Promise.all([
    context.trusted.from("profiles").select("id,full_name,role,wallet_address,created_at").order("created_at", { ascending: false }),
    context.trusted.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);
  if (error || usersError) return NextResponse.json({ error: "User accounts could not be loaded." }, { status: 500 });
  const emailById = new Map((userList?.users || []).map((user) => [user.id, user.email || ""]));
  const users = (profiles || []).map((profile) => ({ ...profile, email: emailById.get(profile.id) || "", status: "Active" }));
  const counts = {
    total: users.length, creators: users.filter((user) => user.role === "creator").length,
    donors: users.filter((user) => user.role === "donor").length,
    reviewers: users.filter((user) => user.role === "reviewer").length,
    admins: users.filter((user) => user.role === "admin").length,
  };
  return NextResponse.json({ users, counts }, { headers: { "Cache-Control": "no-store" } });
}
