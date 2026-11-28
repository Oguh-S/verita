"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import BrandLockup from "@/components/brand-lockup";

export default function ReviewerLoginPage() {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    async function resumeInvitedSession() {
      if (!supabase) return;
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      if (active && profile?.role === "reviewer") {
        router.replace("/dashboard/reviews");
        router.refresh();
      }
    }
    void resumeInvitedSession();
    return () => { active = false; };
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setMessage("Supabase is not configured. Check the local environment settings."); return; }
    const form = new FormData(event.currentTarget);
    setSubmitting(true); setMessage("");
    const { data, error } = await supabase.auth.signInWithPassword({ email: String(form.get("email")), password: String(form.get("password")) });
    if (error || !data.user) {
      setSubmitting(false);
      setMessage(error?.message || "Unable to verify this account.");
      return;
    }
    const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
    if (profileError || profile?.role !== "reviewer") {
      await supabase.auth.signOut();
      setSubmitting(false);
      setMessage("This account is not a provisioned reviewer account. Ask a Verita administrator to assign reviewer access.");
      return;
    }
    router.replace("/dashboard/reviews");
    router.refresh();
  }

  return (
    <main className="authPage">
      <section className="authVisual"><BrandLockup className="authLogo" priority /><div className="authVisualContent"><span className="authEyebrow">VERITA REVIEW TEAM</span><h1>Make every decision <span>count.</span></h1><p>Review proposals and milestone evidence with care. Human reviewers make all approval decisions.</p></div><div className="authVisualFooter">Reviewer access is restricted to provisioned accounts.</div></section>
      <section className="authFormSection"><div className="authFormWrapper"><BrandLockup className="authMobileLogo" /><span className="authEyebrow">REVIEWER ACCESS</span><h2>Reviewer login</h2><p className="authSubtitle">Sign in with the email and password for your reviewer account.</p>
        <form className="authForm" onSubmit={handleSubmit}>
          <div className="authField"><label htmlFor="reviewer-email">Email address</label><input id="reviewer-email" name="email" type="email" autoComplete="username" placeholder="you@example.com" required /></div>
          <div className="authField"><label htmlFor="reviewer-password">Password</label><input id="reviewer-password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required /></div>
          {message && <p className="newProjectMessage" role="alert">{message}</p>}
          <button type="submit" className="authSubmit" disabled={submitting}>{submitting ? "Verifying reviewer access..." : "Sign in as reviewer"}</button>
        </form>
        <p className="authSwitch"><Link href="/forgot-password">Forgot password?</Link> · <Link href="/login">Regular login</Link></p><p className="authSwitch">Administrator? <Link href="/admin/login">Admin login</Link></p>
      </div></section>
    </main>
  );
}
