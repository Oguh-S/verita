"use client";
import BrandMark from "@/components/brand-mark";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AdminLoginPage() {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setMessage("Supabase is not configured yet. Add the public keys to .env.local.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    setSubmitting(true);
    setMessage("");
    const { data, error } = await supabase.auth.signInWithPassword({
      email: String(formData.get("email")),
      password: String(formData.get("password")),
    });

    if (error || !data.user) {
      setSubmitting(false);
      setMessage(error?.message || "Unable to verify this account.");
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError || profile?.role !== "admin") {
      await supabase.auth.signOut();
      setSubmitting(false);
      setMessage("This account does not have administrator access. Ask a Verita administrator to provision your account.");
      return;
    }

    router.replace("/dashboard/admin");
    router.refresh();
  }

  return (
    <main className="authPage">
      <section className="authVisual">
        <Link href="/" className="authLogo"><BrandMark /><span className="brandWord">verita<span>.</span></span></Link>
        <div className="authVisualContent">
          <span className="authEyebrow">VERITA PLATFORM TEAM</span>
          <h1>Keep funding <span>accountable.</span></h1>
          <p>Sign in with your provisioned administrator account to manage the Verita platform.</p>
        </div>
        <div className="authVisualFooter">Administrator access is restricted to approved accounts.</div>
      </section>

      <section className="authFormSection">
        <div className="authFormWrapper">
          <Link href="/" className="authMobileLogo"><BrandMark /><span className="brandWord">verita<span>.</span></span></Link>
          <span className="authEyebrow">ADMINISTRATOR ACCESS</span>
          <h2>Admin login</h2>
          <p className="authSubtitle">Use the email and password for your approved admin account.</p>

          <form className="authForm" onSubmit={handleSubmit}>
            <div className="authField">
              <label htmlFor="admin-email">Email address</label>
              <input id="admin-email" name="email" type="email" autoComplete="username" placeholder="you@example.com" required />
            </div>
            <div className="authField">
              <label htmlFor="admin-password">Password</label>
              <input id="admin-password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required />
            </div>
            {message && <p className="newProjectMessage" role="alert">{message}</p>}
            <button type="submit" className="authSubmit" disabled={submitting}>
              {submitting ? "Verifying access…" : "Sign in as admin"}
            </button>
          </form>

          <p className="authSwitch"><Link href="/login">Return to regular login</Link></p>
        </div>
      </section>
    </main>
  );
}
