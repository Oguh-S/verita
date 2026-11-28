"use client";

import { Connection, PublicKey, Transaction, VersionedTransaction, clusterApiUrl } from "@solana/web3.js";

export type SolanaProvider = {
  isPhantom?: boolean;
  publicKey?: PublicKey;
  connect: () => Promise<{ publicKey: PublicKey }>;
  disconnect?: () => Promise<void>;
  signTransaction?: <T extends Transaction | VersionedTransaction>(transaction: T) => Promise<T>;
  signAllTransactions?: <T extends Transaction | VersionedTransaction>(transactions: T[]) => Promise<T[]>;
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

export async function verifyTransaction(signature: string) {
  const transaction = await connection.getTransaction(signature, {
    maxSupportedTransactionVersion: 0,
  });
  return Boolean(transaction && !transaction.meta?.err);
}
