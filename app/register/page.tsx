"use client";
import BrandMark from "@/components/brand-mark";
import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return setMessage("Supabase is not configured yet. Add the public keys to .env.local.");
    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password"));
    if (password !== String(formData.get("confirmPassword"))) return setMessage("Passwords do not match.");
    setSubmitting(true);
    setMessage("");
    const { data, error } = await supabase.auth.signUp({
      email: String(formData.get("email")), password,
      options: { data: { full_name: String(formData.get("fullname")), role: String(formData.get("role")) } },
    });
    setSubmitting(false);
    setMessage(error ? error.message : "Check your email to confirm your account, then log in.");
  }

  return (
    <main className="authPage">
      <section className="authVisual">
        <Link href="/" className="authLogo">
          <BrandMark /><span className="brandWord">verita<span>.</span></span>
        </Link>

        <div className="authVisualContent">
          <span className="authEyebrow">BE PART OF THE CHANGE</span>

          <h1>
            Your next step could create <span>real impact.</span>
          </h1>

          <p>
            Join Verita to support meaningful projects, build community
            initiatives and make every contribution count.
          </p>
        </div>

        <div className="authVisualFooter">
          Transparent funding. Measurable impact.
        </div>
      </section>

      <section className="authFormSection registerFormSection">
        <div className="authFormWrapper">
          <Link href="/" className="authMobileLogo">
            <BrandMark /><span className="brandWord">verita<span>.</span></span>
          </Link>

          <span className="authEyebrow">CREATE YOUR ACCOUNT</span>

          <h2>Join Verita</h2>

          <p className="authSubtitle">
            Create an account and become part of a community driving change.
          </p>

          <form className="authForm registerForm" onSubmit={handleSubmit}>
            <div className="authField">
              <label htmlFor="fullname">Full name</label>
              <input
                id="fullname"
                name="fullname"
                type="text"
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className="authField">
              <label htmlFor="registerEmail">Email address</label>
              <input
                id="registerEmail"
                name="email"
                type="email"
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="authField">
              <label htmlFor="registerPassword">Password</label>

              <div className="authPasswordInput">
                <input
                  id="registerPassword"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  required
                  minLength={8}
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

            <div className="authField">
              <label htmlFor="confirmPassword">Confirm password</label>

              <div className="authPasswordInput">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  required
                  minLength={8}
                />

                <button
                  type="button"
                  className="passwordToggle"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? "🙈" : "👁"}
                </button>
              </div>
            </div>

            <div className="authField">
              <label htmlFor="role">I want to join as a</label>

              <select
                id="role"
                name="role"
                className="authSelect"
                required
                defaultValue=""
              >
                <option value="" disabled>
                  Select your account type
                </option>
                <option value="creator">Project Creator</option>
                <option value="donor">Donor</option>
              </select>
            </div>

            <p className="authSubtitle">
              Reviewer and Administrator accounts are assigned separately
              by Verita to protect platform integrity.
            </p>

            <label className="authRemember">
              <input type="checkbox" required />
              <span>
                I agree to Verita's Terms of Service and Privacy Policy.
              </span>
            </label>

            {message && <p className="newProjectMessage">{message}</p>}
            <button type="submit" className="authSubmit" disabled={submitting}>
              {submitting ? "Creating account…" : "Create Account"}
            </button>
          </form>

          <p className="authSwitch">
            Already have an account? <Link href="/login">Log in</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
