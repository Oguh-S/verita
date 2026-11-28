import { NextRequest, NextResponse } from "next/server";
import { getPublicSupabaseServerClient, getTrustedSupabaseServerClient } from "@/lib/supabase-server";

export const runtime = "nodejs";

async function requireAdmin(request: NextRequest) {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return { error: NextResponse.json({ error: "Sign in as an administrator." }, { status: 401 }) };
  const authClient = getPublicSupabaseServerClient();
  const trusted = getTrustedSupabaseServerClient();
  if (!authClient || !trusted) return { error: NextResponse.json({ error: "Reviewer management is not configured on the server." }, { status: 503 }) };
  const { data: { user }, error } = await authClient.auth.getUser(token);
  if (error || !user) return { error: NextResponse.json({ error: "Your session is invalid or expired." }, { status: 401 }) };
  const { data: profile, error: profileError } = await trusted.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profileError || profile?.role !== "admin") return { error: NextResponse.json({ error: "Only administrators can manage reviewer accounts." }, { status: 403 }) };
  return { trusted, userId: user.id };
}

export async function GET(request: NextRequest) {
  const context = await requireAdmin(request);
  if ("error" in context) return context.error;
  const { data: profiles, error } = await context.trusted.from("profiles")
    .select("id,full_name,wallet_address,created_at").eq("role", "reviewer").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Unable to load reviewer accounts." }, { status: 500 });
  const { data: userList, error: usersError } = await context.trusted.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (usersError) return NextResponse.json({ error: "Unable to load reviewer email addresses." }, { status: 500 });
  const emails = new Map((userList.users || []).map((user) => [user.id, user.email || ""]));
  return NextResponse.json({
    reviewers: (profiles || []).map((profile) => ({ ...profile, email: emails.get(profile.id) || "" })),
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const context = await requireAdmin(request);
  if ("error" in context) return context.error;
  let body: { email?: unknown; fullName?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || fullName.length < 2 || fullName.length > 120) {
    return NextResponse.json({ error: "Enter a valid email and a name between 2 and 120 characters." }, { status: 400 });
  }
  const { count, error: countError } = await context.trusted.from("profiles")
    .select("id", { count: "exact", head: true }).eq("role", "reviewer");
  if (countError) return NextResponse.json({ error: "Unable to check reviewer capacity." }, { status: 500 });
  if ((count || 0) >= 3) return NextResponse.json({ error: "The Verita on-chain reviewer configuration supports up to three reviewers." }, { status: 409 });

  const redirectTo = new URL("/reviewer/login", request.url).toString();
  const { data, error } = await context.trusted.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName },
    redirectTo,
  });
  if (error || !data.user) {
    const duplicate = /already|registered|exists/i.test(error?.message || "");
    return NextResponse.json({ error: duplicate ? "That email already has a Verita account. Assign reviewer access to the existing account instead." : "Unable to send the reviewer invitation. Check Supabase email settings and try again." }, { status: duplicate ? 409 : 502 });
  }
  const { data: updated, error: profileError } = await context.trusted.from("profiles")
    .update({ full_name: fullName, role: "reviewer" }).eq("id", data.user.id).select("id").maybeSingle();
  if (profileError) return NextResponse.json({ error: "The invite was sent, but reviewer access could not be saved. Contact the platform administrator." }, { status: 500 });
  if (!updated) {
    const { error: insertError } = await context.trusted.from("profiles").insert({ id: data.user.id, full_name: fullName, role: "reviewer" });
    if (insertError) return NextResponse.json({ error: "The invite was sent, but reviewer access could not be saved. Contact the platform administrator." }, { status: 500 });
  }
  return NextResponse.json({ invited: true, email }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
