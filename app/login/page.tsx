"use client";

import { useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  return (
    <main className="authPage">
      <section className="authVisual">
        <Link href="/" className="authLogo">
          verita<span>.</span>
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
            verita<span>.</span>
          </Link>

          <span className="authEyebrow">WELCOME BACK</span>

          <h2>Log in to Verita</h2>

          <p className="authSubtitle">
            Welcome back! Enter your details to access your account.
          </p>

          <form className="authForm">
            <div className="authField">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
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

            <button type="button" className="authSubmit">
              Log in
            </button>
          </form>

          <p className="authSwitch">
            Don't have an account?{" "}
            <Link href="/register">Create an account</Link>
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
