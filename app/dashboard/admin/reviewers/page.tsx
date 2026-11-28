"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";

type Reviewer = { id: string; full_name: string | null; email: string; wallet_address: string | null; created_at: string };

export default function AdminReviewersPage() {
  const [reviewers, setReviewers] = useState<Reviewer[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [reload, setReload] = useState(0);

  const getToken = useCallback(async () => {
    const { data } = await supabase?.auth.getSession() || { data: { session: null } };
    return data.session?.access_token || "";
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { setErrorMessage("Supabase is not configured."); setLoading(false); return; }
      const token = await getToken();
      const response = await fetch("/api/admin/reviewers", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const result = await response.json();
      if (!active) return;
      if (!response.ok) setErrorMessage(result.error || "Unable to load reviewer accounts.");
      else setReviewers(result.reviewers || []);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [getToken, reload]);

  async function inviteReviewer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setSubmitting(true); setMessage(""); setErrorMessage("");
    const token = await getToken();
    const response = await fetch("/api/admin/reviewers", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ fullName: name.trim(), email: email.trim() }),
    });
    const result = await response.json();
    if (!response.ok) setErrorMessage(result.error || "The reviewer invitation could not be sent.");
    else {
      setMessage(`Invitation sent to ${result.email}. They can create a password and sign in at /reviewer/login.`);
      setName(""); setEmail(""); setReload((value) => value + 1);
    }
    setSubmitting(false);
  }

  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome"><div><span className="dashboardEyebrow">PLATFORM TEAM</span><h1>Manage reviewers</h1><p>Invite reviewer accounts and check which Devnet wallets they have connected.</p></div></section>
      {(message || errorMessage) && <p className={errorMessage ? "profileFeedback profileError" : "profileFeedback"} role={errorMessage ? "alert" : "status"}>{errorMessage || message}</p>}
      <section className="profileSection">
        <div className="profileSectionHeading"><div><h2>Reviewer accounts <span className="reviewerCount">{reviewers.length}/3</span></h2><p>Invitations are sent through Supabase Auth. Reviewer accounts cannot be self-assigned.</p></div></div>
        <form className="reviewerInviteForm" onSubmit={inviteReviewer}>
          <label className="profileField"><span>Reviewer name</span><input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={120} required /></label>
          <label className="profileField"><span>Email address</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <button type="submit" className="dashboardPrimaryButton" disabled={submitting || reviewers.length >= 3}>{submitting ? "Sending invite..." : "Invite reviewer"}</button>
        </form>
        {reviewers.length >= 3 && <p className="profileHelper">The on-chain program supports three reviewer addresses. Remove or replace a reviewer before inviting another.</p>}
      </section>
      <section className="profileSection">
        <div className="profileSectionHeading"><div><h2>Current reviewers</h2><p>Account and wallet information comes from Supabase.</p></div><Link href="/reviewer/login" className="reviewerLoginLink">Reviewer login ↗</Link></div>
        {loading ? <p role="status">Loading reviewer accounts...</p> : reviewers.length ? <div className="reviewerAccountList">{reviewers.map((reviewer) => <article className="reviewerAccountCard" key={reviewer.id}><div className="profileAvatar">{(reviewer.full_name || reviewer.email || "R").slice(0, 1).toUpperCase()}</div><div className="reviewerAccountInfo"><strong>{reviewer.full_name || "Reviewer"}</strong><span>{reviewer.email}</span><small>Wallet: {reviewer.wallet_address || "Not connected"}</small></div><time dateTime={reviewer.created_at}>Added {new Date(reviewer.created_at).toLocaleDateString()}</time></article>)}</div> : <div className="adminEmptyState">No reviewer accounts yet. Invite your first reviewer above.</div>}
      </section>
    </div>
  );
}
