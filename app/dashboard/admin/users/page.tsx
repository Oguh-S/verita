"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type UserRow = { id: string; full_name: string | null; email: string; role: string; wallet_address: string | null; status: string; created_at: string };
type Counts = { total: number; creators: number; donors: number; reviewers: number; admins: number };

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [counts, setCounts] = useState<Counts>({ total: 0, creators: 0, donors: 0, reviewers: 0, admins: 0 });
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { session } } = await supabase?.auth.getSession() || { data: { session: null } };
      if (!session) { setMessage("Sign in as an administrator to view user accounts."); return; }
      const response = await fetch("/api/admin/users", { headers: { Authorization: "Bearer " + session.access_token }, cache: "no-store" });
      const result = await response.json();
      if (!active) return;
      if (!response.ok) setMessage(result.error || "User accounts could not be loaded.");
      else { setUsers(result.users || []); setCounts(result.counts || { total: 0, creators: 0, donors: 0, reviewers: 0, admins: 0 }); }
    }
    void load();
    return () => { active = false; };
  }, []);
  const filtered = useMemo(() => users.filter((user) => {
    const text = (user.full_name || "") + " " + user.email + " " + (user.wallet_address || "");
    return text.toLowerCase().includes(search.toLowerCase()) && (roleFilter === "All" || user.role === roleFilter);
  }), [users, search, roleFilter]);
  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome"><div><span className="dashboardEyebrow">PLATFORM MANAGEMENT</span><h1>Manage Users</h1><p>View registered accounts, their assigned roles and verified wallet addresses.</p></div></section>
      <section className="dashboardStats">
        <article className="dashboardStatCard statLime"><div className="statIcon">♙</div><span>Total users</span><strong>{counts.total}</strong><small>Registered accounts</small></article>
        <article className="dashboardStatCard statGold"><div className="statIcon">▣</div><span>Project creators</span><strong>{counts.creators}</strong><small>Project owners</small></article>
        <article className="dashboardStatCard statNavy"><div className="statIcon">↗</div><span>Donors</span><strong>{counts.donors}</strong><small>Community supporters</small></article>
        <article className="dashboardStatCard statCoral"><div className="statIcon">✓</div><span>Reviewers</span><strong>{counts.reviewers}</strong><small>Assigned reviewers</small></article>
      </section>
      <section className="dashboardPanel adminManagementPanel">
        <div className="dashboardPanelHeading"><div><span className="dashboardEyebrow">ACCOUNT DIRECTORY</span><h2>Registered accounts</h2></div><span className="adminUserCount">{filtered.length} of {users.length} accounts</span></div>
        <div className="adminProjectFilters"><input type="search" placeholder="Search by name, email or wallet..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search users" /><select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} aria-label="Filter users"><option value="All">All roles</option><option value="creator">Creators</option><option value="donor">Donors</option><option value="reviewer">Reviewers</option><option value="admin">Administrators</option></select></div>
        {message && <p role="alert">{message}</p>}
        <div className="adminTableWrapper"><table className="adminManagementTable"><thead><tr><th>User</th><th>Role</th><th>Wallet address</th><th>Status</th></tr></thead><tbody>{filtered.length ? filtered.map((user) => <tr key={user.id}><td><div className="adminUserIdentity"><strong>{user.full_name || "Account"}</strong><small>{user.email}</small></div></td><td>{user.role}</td><td><code>{user.wallet_address || "Not linked"}</code></td><td><span className="adminStatus">{user.status}</span></td></tr>) : <tr><td colSpan={4} className="adminEmptyState">{message ? "User accounts are unavailable." : "No accounts match your search or role."}</td></tr>}</tbody></table></div>
      </section>
    </div>
  );
}
