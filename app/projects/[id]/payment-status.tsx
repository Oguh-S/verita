"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type VerifyResponse = {
  status?: "pending" | "confirmed" | "unlinked" | "failed";
  signature?: string;
  error?: string;
};

export default function PaymentStatus({ projectId, reference }: { projectId: string; reference: string }) {
  const router = useRouter();
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState("");
  const [signature, setSignature] = useState("");

  async function verifyPayment() {
    const query = new URLSearchParams({ projectId, reference });
    const response = await fetch(`/api/solana-pay/verify?${query.toString()}`, { cache: "no-store" });
    const result = await response.json() as VerifyResponse;
    if (!response.ok) {
      setMessage(result.error || "Payment status could not be checked.");
      return true;
    }
    if (result.status === "confirmed" && result.signature) {
      setSignature(result.signature);
      setMessage("Payment confirmed on Solana and added to the project record.");
      const currentUrl = new URL(window.location.href);
      if (currentUrl.searchParams.get("paymentReference") === reference) {
        currentUrl.searchParams.delete("paymentReference");
        window.history.replaceState(null, "", currentUrl.pathname + currentUrl.search + currentUrl.hash);
      }
      router.refresh();
      return true;
    }
    if (result.status === "unlinked") {
      setMessage("This wallet must be linked to a Verita account before it can contribute.");
      return true;
    }
    if (result.status === "failed") {
      setMessage(result.error || "The Solana transaction failed.");
      return true;
    }
    return false;
  }

  async function checkOnce() {
    setChecking(true);
    setMessage("");
    try {
      const finished = await verifyPayment();
      if (!finished) setMessage("No confirmed payment found yet. Check again after approving in Phantom.");
    } catch {
      setMessage("The payment status could not be checked. Try again in a moment.");
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("paymentReference") !== reference) return;
    let active = true;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    setChecking(true);

    const poll = async () => {
      try {
        const finished = await verifyPayment();
        if (!active || finished) {
          setChecking(false);
          return;
        }
      } catch {
        // Keep checking while the wallet's confirmed transaction becomes visible on Devnet.
      }
      attempts += 1;
      if (attempts >= 24) {
        setMessage("Payment is still pending. Use Check payment status to retry.");
        setChecking(false);
        return;
      }
      timer = setTimeout(() => void poll(), 2500);
    };

    void poll();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [projectId, reference]);

  return (
    <div className="paymentStatus">
      <button className="paymentStatusButton" type="button" disabled={checking} onClick={() => void checkOnce()}>
        {checking ? "Checking payment..." : "Check payment status"}
      </button>
      {message && <p role="status">{message}</p>}
      {signature && (
        <a href={`https://explorer.solana.com/tx/${signature}?cluster=devnet`} target="_blank" rel="noreferrer">
          View transaction on Solana Explorer
        </a>
      )}
    </div>
  );
}
