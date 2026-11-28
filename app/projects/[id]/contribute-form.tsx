"use client";

import { useState } from "react";
import { connectAndBindWallet } from "@/lib/solana";
import { contributeToEscrow } from "@/lib/anchor";
import { supabase } from "@/lib/supabase";

export default function ContributeForm({ projectId, projectAddress }: { projectId: string; projectAddress: string }) {
  const [amount, setAmount] = useState("0.1");
  const [message, setMessage] = useState("");
  const [signature, setSignature] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = amount.trim();
    if (!/^\d+(\.\d{1,9})?$/.test(value) || Number(value) <= 0) {
      setMessage("Enter an amount greater than zero with up to 9 decimal places.");
      return;
    }
    const [whole, fraction = ""] = value.split(".");
    const lamports = BigInt(whole) * BigInt(1_000_000_000) + BigInt(fraction.padEnd(9, "0") || "0");
    setSubmitting(true);
    setMessage("");
    setSignature("");
    try {
      await connectAndBindWallet();
      const tx = await contributeToEscrow(projectAddress, lamports.toString());
      setSignature(tx);
      if (!supabase) throw new Error("The wallet transaction was sent, but contribution recording is unavailable because Supabase is not configured.");
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("The wallet transaction was sent. Sign in to verify and record your contribution.");
      const response = await fetch("/api/contributions/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ projectId, signature: tx }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Transaction sent, but its database record could not be verified.");
      setMessage("Contribution confirmed on Solana and independently verified for the project record.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The contribution could not be sent.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="contributeForm" onSubmit={submit}>
      <label htmlFor="contributionAmount">Contribution amount (SOL)</label>
      <input
        id="contributionAmount"
        type="number"
        min="0.000000001"
        step="0.000000001"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        required
      />
      <button className="contributeButton" type="submit" disabled={submitting}>
        {submitting ? "Waiting for wallet…" : "Contribute with Phantom"}
      </button>
      {message && <p role="status">{message}</p>}
      {signature && (
        <a href={`https://explorer.solana.com/tx/${signature}?cluster=devnet`} target="_blank" rel="noreferrer">
          View transaction on Solana Explorer ↗
        </a>
      )}
    </form>
  );
}
