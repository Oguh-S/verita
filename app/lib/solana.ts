"use client";

import { Connection, PublicKey, Transaction, VersionedTransaction, clusterApiUrl } from "@solana/web3.js";

export type SolanaProvider = {
  isPhantom?: boolean;
  publicKey?: PublicKey;
  connect: () => Promise<{ publicKey: PublicKey }>;
  disconnect?: () => Promise<void>;
  signTransaction?: <T extends Transaction | VersionedTransaction>(transaction: T) => Promise<T>;
  signAllTransactions?: <T extends Transaction | VersionedTransaction>(transactions: T[]) => Promise<T[]>;
  signMessage?: (message: Uint8Array, display?: "utf8") => Promise<{ signature: Uint8Array }>;
};

declare global {
  interface Window {
    solana?: SolanaProvider;
  }
}

export const connection = new Connection(
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || clusterApiUrl("devnet"),
  "confirmed"
);

export function getWalletProvider() {
  if (typeof window === "undefined" || !window.solana?.isPhantom) {
    throw new Error("Phantom wallet was not found. Install Phantom to continue.");
  }
  return window.solana;
}

export async function connectWallet() {
  const provider = getWalletProvider();
  const result = await provider.connect();
  return result.publicKey.toBase58();
}

export async function connectAndBindWallet() {
  const provider = getWalletProvider();
  if (!provider.signMessage) throw new Error("This wallet cannot sign a verification message.");
  const { publicKey } = await provider.connect();
  const { supabase } = await import("@/lib/supabase");
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session) throw new Error("Sign in before linking a wallet.");
  const timestamp = Date.now();
  const message = `Verita wallet binding\nuser:${session.user.id}\ntime:${timestamp}`;
  const signed = await provider.signMessage(new TextEncoder().encode(message), "utf8");
  const signature = btoa(String.fromCharCode(...signed.signature));
  const response = await fetch("/api/wallets/bind", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ wallet: publicKey.toBase58(), timestamp, signature }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Wallet verification failed.");
  return publicKey.toBase58();
}

export async function verifyTransaction(signature: string) {
  const transaction = await connection.getTransaction(signature, {
    maxSupportedTransactionVersion: 0,
  });
  return Boolean(transaction && !transaction.meta?.err);
}
