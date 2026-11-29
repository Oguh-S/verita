"use client";

import { useState } from "react";

export default function CopyEscrowAddressButton({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function copyAddress() {
    setCopied(false);
    setError("");
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
    } catch {
      setError("Select the address above and copy it manually.");
    }
  }

  return (
    <div className="paymentAddressActions">
      <button className="paymentQrCopyButton" type="button" onClick={() => void copyAddress()}>
        {copied ? "Address copied" : "Copy escrow address"}
      </button>
      {error && <span role="status">{error}</span>}
    </div>
  );
}
