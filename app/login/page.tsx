"use client";
import BrandMark from "@/components/brand-mark";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return setMessage("Supabase is not configured yet. Add the public keys to .env.local.");
    const formData = new FormData(event.currentTarget);
    setSubmitting(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithPassword({
      email: String(formData.get("email")),
      password: String(formData.get("password")),
    });
    setSubmitting(false);
    if (error) return setMessage(error.message);
    router.push("/dashboard");
  }
  return (
    <main className="authPage">
      <section className="authVisual">
        <Link href="/" className="authLogo">
          <BrandMark /><span className="brandWord">verita<span>.</span></span>
        </Link>

        <div className="authVisualContent">
          <span className="authEyebrow">FUNDING WITH PURPOSE</span>

          <h1>
            Every good idea deserves a chance to <span>grow.</span>
          </h1>

          <p>
            Join a community making meaningful projects possible through
            transparent and accountable funding.
          </p>
        </div>

        <div className="authVisualFooter">
          Transparent funding. Measurable impact.
        </div>
      </section>

      <section className="authFormSection">
        <div className="authFormWrapper">
          <Link href="/" className="authMobileLogo">
            <BrandMark /><span className="brandWord">verita<span>.</span></span>
          </Link>

          <span className="authEyebrow">WELCOME BACK</span>

          <h2>Log in to Verita</h2>

          <p className="authSubtitle">
            Welcome back! Enter your details to access your account.
          </p>

          <form className="authForm" onSubmit={handleSubmit}>
            <div className="authField">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="authField">
              <div className="authPasswordLabel">
                <label htmlFor="password">Password</label>
                <Link href="/forgot-password">Forgot password?</Link>
              </div>

              <div className="authPasswordInput">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  required
                />

                <button
                  type="button"
                  className="passwordToggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "🙈" : "👁"}
                </button>
              </div>
            </div>

            <label className="authRemember">
              <input type="checkbox" />
              <span>Remember me</span>
            </label>

            {message && <p className="newProjectMessage">{message}</p>}
            <button type="submit" className="authSubmit" disabled={submitting}>
              {submitting ? "Logging in…" : "Log in"}
            </button>
          </form>

          <p className="authSwitch">
            Don't have an account?{" "}
            <Link href="/register">Create an account</Link>
          </p>

          <p className="authSwitch">
            Verita team member? <Link href="/admin/login">Admin login</Link>
          </p>

          <p className="authDisclaimer">
            By continuing, you agree to Verita's Terms of Service and Privacy
            Policy.
          </p>
        </div>
      </section>
    </main>
  );
}
