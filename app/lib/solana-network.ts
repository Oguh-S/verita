import { clusterApiUrl } from "@solana/web3.js";

const configuredDevnetRpc = process.env.NEXT_PUBLIC_SOLANA_RPC_URL;
function isDevnetRpc(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && parsed.hostname.toLowerCase().includes("devnet");
  } catch {
    return false;
  }
}

// The app is deliberately restricted to Devnet while testing. A mainnet or
// unknown endpoint in the environment is ignored and falls back to public Devnet.
export const DEVNET_RPC_URL = isDevnetRpc(configuredDevnetRpc)
  ? configuredDevnetRpc
  : clusterApiUrl("devnet");
export const SOLANA_NETWORK_LABEL = "Solana Devnet";
