"use client";

import { useState } from "react";
import { connectWallet } from "@/lib/solana";
import { contributeToEscrow } from "@/lib/anchor";

export default function ContributeForm({ projectAddress }: { projectAddress: string }) {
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
      await connectWallet();
      const tx = await contributeToEscrow(projectAddress, lamports.toString());
      setSignature(tx);
      setMessage("Contribution confirmed on Solana Devnet.");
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
