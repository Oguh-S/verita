"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { PublicKey } from "@solana/web3.js";
import { useDashboardRole } from "../role-context";

type ProfileRecord = { id: string; full_name: string | null; wallet_address: string | null; created_at: string };
type SessionRecord = { expires_at?: number; user: { email?: string; last_sign_in_at?: string } };
const roleNames = { creator: "Project Creator", donor: "Community Donor", reviewer: "Project Reviewer", admin: "Administrator" };

export default function ProfilePage() {
  const router = useRouter();
  const { role, displayName, setDisplayName } = useDashboardRole();
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [session, setSession] = useState<SessionRecord | null>(null);
  const [name, setName] = useState(displayName);
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [wallet, setWallet] = useState("");
  const [walletInput, setWalletInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const email = session?.user.email || "";

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      if (!supabase) { setErrorMessage("Supabase is not configured."); setLoading(false); return; }
      const [{ data: { user }, error: userError }, { data: sessionData }] = await Promise.all([supabase.auth.getUser(), supabase.auth.getSession()]);
      if (!active) return;
      if (userError || !user) { router.replace("/login"); return; }
      setSession(sessionData.session as SessionRecord | null);
      const { data, error } = await supabase.from("profiles").select("id,full_name,wallet_address,created_at").eq("id", user.id).maybeSingle();
      if (!active) return;
      if (error || !data) setErrorMessage(error?.message || "Your profile could not be loaded.");
      else {
        const account = data as ProfileRecord;
        setProfile(account);
        setName(account.full_name || String(user.user_metadata?.full_name || ""));
        setWallet(account.wallet_address || "");
        setWalletInput(account.wallet_address || "");
      }
      setLoading(false);
    }
    void loadProfile();
    return () => { active = false; };
  }, [router]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !profile) return;
    setBusy(true); setMessage(""); setErrorMessage("");
    const cleanName = name.trim();
    const { error } = await supabase.from("profiles").update({ full_name: cleanName }).eq("id", profile.id);
    if (error) setErrorMessage(error.message);
    else { setProfile({ ...profile, full_name: cleanName }); setDisplayName(cleanName); setMessage("Your profile was updated."); }
    setBusy(false);
  }

  async function updateEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !newEmail.trim()) return;
    setBusy(true); setMessage(""); setErrorMessage("");
    const { error } = await supabase.auth.updateUser({ email: newEmail.trim() });
    if (error) setErrorMessage(error.message);
    else { setMessage("Check your new email address to confirm the change."); setNewEmail(""); }
    setBusy(false);
  }

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    if (newPassword.length < 8) { setErrorMessage("Use at least 8 characters for your new password."); return; }
    if (newPassword !== confirmPassword) { setErrorMessage("The passwords do not match."); return; }
    setBusy(true); setMessage(""); setErrorMessage("");
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) setErrorMessage(error.message);
    else { setMessage("Your password was changed."); setNewPassword(""); setConfirmPassword(""); }
    setBusy(false);
  }

  async function signOutOtherSessions() {
    if (!supabase) return;
    setBusy(true); setMessage(""); setErrorMessage("");
    const { error } = await supabase.auth.signOut({ scope: "others" });
    if (error) setErrorMessage(error.message);
    else setMessage("Other active sessions have been signed out.");
    setBusy(false);
  }

  async function signOutThisSession() {
    if (!supabase) return;
    await supabase.auth.signOut({ scope: "local" });
    router.replace("/login");
    router.refresh();
  }

  async function saveWalletAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !profile) return;
    let address: string;
    try {
      address = new PublicKey(walletInput.trim()).toBase58();
    } catch {
      setErrorMessage("Enter a valid Solana public wallet address.");
      return;
    }
    setBusy(true); setMessage(""); setErrorMessage("");
    try {
      const { error } = await supabase.from("profiles").update({ wallet_address: address }).eq("id", profile.id);
      if (error) {
        setErrorMessage(error.code === "23505" ? "That wallet address is already linked to another account." : "Unable to save this wallet address.");
      } else {
        setWallet(address);
        setWalletInput(address);
        setProfile({ ...profile, wallet_address: address });
        setMessage("Your Devnet wallet address was saved.");
      }
    } catch {
      setErrorMessage("Unable to save this wallet address. Try again when your connection is available.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="dashboardContent" aria-live="polite">Loading your profile...</main>;

  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome"><div><span className="dashboardEyebrow">YOUR ACCOUNT</span><h1>Profile & Settings</h1><p>Manage your personal details, sign-in security and linked Devnet wallet.</p></div></section>
      <section className="profileOverview">
        <div className="profileAvatar">{(displayName || email || roleNames[role]).slice(0, 1).toUpperCase()}</div>
        <div className="profileIdentity"><h2>{displayName || "Verita member"}</h2><p>{roleNames[role]}</p><span>{email}</span></div>
        <span className="profileAccountStatus">Verified account</span>
      </section>
      {(message || errorMessage) && <p className={errorMessage ? "profileFeedback profileError" : "profileFeedback"} role={errorMessage ? "alert" : "status"}>{errorMessage || message}</p>}

      <section className="profileSection">
        <div className="profileSectionHeading"><div><h2>Personal information</h2><p>Your profile details are saved to your Verita account.</p></div></div>
        <form className="profileForm" onSubmit={saveProfile}>
          <label className="profileField"><span>Full name</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required /></label>
          <label className="profileField"><span>Email address</span><input value={email} readOnly /></label>
          <label className="profileField"><span>Account role</span><input value={roleNames[role]} readOnly /></label>
          <label className="profileField"><span>Member since</span><input value={profile ? new Date(profile.created_at).toLocaleDateString() : "—"} readOnly /></label>
          <button className="dashboardPrimaryButton" type="submit" disabled={busy}>Save profile</button>
        </form>
      </section>

      <section className="profileSection">
        <div className="profileSectionHeading"><div><h2>Email address</h2><p>Supabase will send a confirmation link before the new address takes effect.</p></div></div>
        <form className="profileForm profileInlineForm" onSubmit={updateEmail}>
          <label className="profileField"><span>New email</span><input type="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} placeholder="name@example.com" required /></label>
          <button className="dashboardSecondaryButton" type="submit" disabled={busy}>Send confirmation</button>
        </form>
      </section>

      <section className="profileSection">
        <div className="profileSectionHeading"><div><h2>Password & sign-in</h2><p>Change your password while signed in to this account.</p></div></div>
        <form className="profileForm" onSubmit={updatePassword}>
          <label className="profileField"><span>New password</span><input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></label>
          <label className="profileField"><span>Confirm new password</span><input type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></label>
          <button className="dashboardPrimaryButton" type="submit" disabled={busy}>Update password</button>
        </form>
      </section>

      <section className="profileSection">
        <div className="profileSectionHeading"><div><h2>Active sessions</h2><p>Manage this browser and revoke other signed-in sessions.</p></div><span className="sessionBadge">THIS BROWSER</span></div>
        <div className="sessionCard"><div className="sessionDeviceIcon">Browser</div><div className="sessionDetails"><strong>Current browser session</strong><span>Signed in as {email || "your account"}</span><small>Last sign-in: {session?.user.last_sign_in_at ? new Date(session.user.last_sign_in_at).toLocaleString() : "Current session"}</small><small>Session expires: {session?.expires_at ? new Date(session.expires_at * 1000).toLocaleString() : "Managed by Supabase"}</small></div><span className="sessionCurrent">Active</span></div>
        <div className="sessionActions"><button type="button" className="dashboardSecondaryButton" onClick={() => void signOutOtherSessions()} disabled={busy}>Sign out other sessions</button><button type="button" className="sessionDangerButton" onClick={() => void signOutThisSession()}>Sign out this browser</button></div>
      </section>

      <section className="profileSection">
        <div className="profileSectionHeading"><div><h2>Solana Devnet wallet</h2><p>Paste your public wallet address to link it to this account.</p></div><span className="sessionBadge">DEVNET</span></div>
        <div className="profileWallet"><div className="profileWalletIcon">◎</div><div className="profileWalletInfo"><strong>Linked wallet</strong><span>{wallet || "No wallet linked"}</span></div></div>
        <form className="profileForm profileInlineForm" onSubmit={saveWalletAddress}>
          <label className="profileField"><span>Wallet public address</span><input type="text" value={walletInput} onChange={(event) => setWalletInput(event.target.value)} placeholder="Paste your Solana Devnet address" autoComplete="off" spellCheck={false} maxLength={44} required /></label>
          <button type="submit" className="dashboardSecondaryButton" disabled={busy}>{busy ? "Saving wallet…" : "Save wallet address"}</button>
        </form>
        <p className="profileHelper">This saves the public address only. Phantom is still used to approve transactions from that wallet. <a href="https://faucet.solana.com/" target="_blank" rel="noreferrer">Request test SOL from the Solana Devnet faucet ↗</a></p>
      </section>
      <footer className="dashboardFooter"><span>© 2026 Verita. Funding with purpose.</span><Link href="/about">About Verita</Link></footer>
    </div>
  );
}
