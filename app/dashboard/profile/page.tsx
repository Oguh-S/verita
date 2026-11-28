"use client";

import Link from "next/link";
import { useState } from "react";
import { connectWallet } from "@/lib/solana";
import { supabase } from "@/lib/supabase";

export default function ProfilePage() {
  const [wallet, setWallet] = useState("");
  const [message, setMessage] = useState("");

  async function handleConnectWallet() {
    try {
      const address = await connectWallet();
      setWallet(address);
      if (supabase) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) await supabase.from("profiles").update({ wallet_address: address }).eq("id", user.id);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Wallet connection failed.");
    }
  }
  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome">
        <div>
          <span className="dashboardEyebrow">YOUR ACCOUNT</span>
          <h1>Profile & Settings</h1>
          <p>
            Manage your personal information and account preferences.
          </p>
        </div>
      </section>

      <section className="profileOverview">
        <div className="profileAvatar">U</div>

        <div className="profileIdentity">
          <h2>Welcome User</h2>
          <p>Community Member</p>
          <span>Verita account</span>
        </div>

        <span className="profileAccountStatus">Demo account</span>
      </section>

      <section className="profileSection">
        <div className="profileSectionHeading">
          <div>
            <h2>Personal information</h2>
            <p>Your basic account details.</p>
          </div>
        </div>

        <div className="profileFields">
          <div className="profileField">
            <label>Full name</label>
            <div>Welcome User</div>
          </div>

          <div className="profileField">
            <label>Email address</label>
            <div>Not provided</div>
          </div>

          <div className="profileField">
            <label>Account role</label>
            <div>Community Member</div>
          </div>

          <div className="profileField">
            <label>Account status</label>
            <div>Demo account</div>
          </div>
        </div>
      </section>

      <section className="profileSection">
        <div className="profileSectionHeading">
          <div>
            <h2>Wallet connection</h2>
            <p>Connect a Solana wallet to interact with Verita.</p>
          </div>
        </div>

        <div className="profileWallet">
          <div className="profileWalletIcon">◎</div>

          <div className="profileWalletInfo">
            <strong>Solana wallet</strong>
            <span>{wallet || "No wallet connected"}</span>
          </div>

          <button type="button" className="dashboardSecondaryButton" onClick={handleConnectWallet}>
            {wallet ? "Connected" : "Connect Phantom"}
          </button>
        </div>

        <p className="profileHelper">
          Wallet signatures are requested only by Phantom. Verita never receives private keys.
        </p>
        {message && <p className="newProjectMessage">{message}</p>}
      </section>

      <section className="profileSection">
        <div className="profileSectionHeading">
          <div>
            <h2>Account preferences</h2>
            <p>Information about your Verita account settings.</p>
          </div>
        </div>

        <div className="profilePreference">
          <div>
            <strong>Account notifications</strong>
            <p>Updates about contributions, projects and milestones.</p>
          </div>
          <span className="preferencePending">Coming soon</span>
        </div>

        <div className="profilePreference">
          <div>
            <strong>Security settings</strong>
            <p>Password and account security management.</p>
          </div>
          <span className="preferencePending">Coming soon</span>
        </div>
      </section>

      <footer className="dashboardFooter">
        <span>© 2026 Verita. Funding with purpose.</span>
        <Link href="/about">About Verita</Link>
      </footer>
    </div>
  );
}
