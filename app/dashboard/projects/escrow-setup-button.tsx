"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { initializeProjectEscrow } from "@/lib/anchor";
import { connectAndBindWallet } from "@/lib/solana";
import { supabase } from "@/lib/supabase";

export default function EscrowSetupButton({ projectId, goalLamports, recipientWallet }: { projectId: string; goalLamports: number; recipientWallet: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function initialize() {
    if (!supabase || busy) return;
    setBusy(true); setMessage("");
    try {
      const creatorWallet = await connectAndBindWallet();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Sign in again before initializing escrow.");
      const { data: rows, error } = await supabase.from("milestones")
        .select("sequence,amount_lamports")
        .eq("project_id", projectId)
        .order("sequence");
      if (error || !rows?.length) throw new Error(error?.message || "This project has no recorded milestones.");
      const random = crypto.getRandomValues(new Uint32Array(2));
      const onChainProjectId = ((BigInt(random[0]) << BigInt(32)) | BigInt(random[1])).toString();
      const initialized = await initializeProjectEscrow(
        creatorWallet,
        recipientWallet,
        onChainProjectId,
        String(goalLamports),
        rows.map((row) => ({ sequence: Number(row.sequence), amountLamports: String(row.amount_lamports) })),
      );
      const response = await fetch("/api/projects/initialize-escrow", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ projectId, onChainProjectId: initialized.projectId, signature: initialized.signature }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `Escrow transaction ${initialized.signature} could not be synchronized.`);
      setMessage("Escrow and milestone allocations initialized and recorded.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Escrow could not be initialized.");
    } finally { setBusy(false); }
  }

  return <div><button type="button" className="dashboardPrimaryButton" disabled={busy} onClick={() => void initialize()}>{busy ? "Initializing escrow…" : "Initialize Devnet escrow"}</button>{message && <p role="status">{message}</p>}<small>Requires an approved project, an initialized platform config, and the creator wallet.</small></div>;
}
