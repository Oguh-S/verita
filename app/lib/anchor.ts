"use client";

import { AnchorProvider, BN, Idl, Program } from "@coral-xyz/anchor";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { connection, getWalletProvider } from "@/lib/solana";

const programId = process.env.NEXT_PUBLIC_VERITA_PROGRAM_ID || "5N9TjU88VXTxh8X2pDjunnkpjSqcDzQvqQnhnCBm8pMP";

// This is the frontend subset of the IDL. Regenerate it from `anchor build`
// before deployment if the on-chain instruction accounts change.
const veritaIdl = {
  address: programId,
  metadata: { name: "verita", version: "0.1.0", spec: "0.1.0" },
  instructions: [{
    name: "contribute", discriminator: [82, 33, 68, 131, 32, 0, 205, 95],
    accounts: [
      { name: "donor", writable: true, signer: true }, { name: "project", writable: true },
      { name: "receipt", writable: true }, { name: "vault", writable: true },
      { name: "systemProgram", address: "11111111111111111111111111111111" },
    ],
    args: [{ name: "amount", type: "u64" }],
  }, {
    name: "approveMilestone", discriminator: [145, 85, 92, 60, 50, 130, 219, 106],
    accounts: [{ name: "reviewer", signer: true }, { name: "project" }, { name: "milestone", writable: true }], args: [],
  }, {
    name: "releaseFunds", discriminator: [225, 88, 91, 108, 126, 52, 2, 26],
    accounts: [
      { name: "caller", signer: true }, { name: "project", writable: true }, { name: "milestone", writable: true },
      { name: "vault", writable: true }, { name: "recipient", writable: true },
      { name: "systemProgram", address: "11111111111111111111111111111111" },
    ], args: [],
  }],
} as unknown as Idl;

export function getVeritaProgram() {
  const wallet = getWalletProvider();
  if (!wallet.publicKey || !wallet.signTransaction || !wallet.signAllTransactions) throw new Error("Connect a signing wallet before sending a transaction.");
  const provider = new AnchorProvider(connection, wallet as never, { commitment: "confirmed" });
  return new Program(veritaIdl, provider);
}

export async function contributeToEscrow(project: string, amountLamports: number | string | bigint) {
  const value = amountLamports.toString();
  if (!/^\d+$/.test(value) || BigInt(value) <= BigInt(0)) throw new Error("Contribution amount must be a positive whole number of lamports.");
  const program = getVeritaProgram();
  const donor = getWalletProvider().publicKey!;
  const projectKey = new PublicKey(project);
  const programKey = new PublicKey(programId);
  const [receipt] = PublicKey.findProgramAddressSync([Buffer.from("contribution"), projectKey.toBuffer(), donor.toBuffer()], programKey);
  const [vault] = PublicKey.findProgramAddressSync([Buffer.from("vault"), projectKey.toBuffer()], programKey);
  const client = program as unknown as { methods: { contribute: (amount: BN) => { accounts: (accounts: Record<string, PublicKey>) => { rpc: () => Promise<string> } } } };
  return client.methods.contribute(new BN(value)).accounts({ donor, project: projectKey, receipt, vault, systemProgram: SystemProgram.programId }).rpc();
}

function milestoneAddress(project: PublicKey, milestoneId: number) {
  const identifier = Buffer.alloc(8);
  identifier.writeBigUInt64LE(BigInt(milestoneId));
  return PublicKey.findProgramAddressSync([Buffer.from("milestone"), project.toBuffer(), identifier], new PublicKey(programId))[0];
}

export async function approveMilestoneOnChain(project: string, milestoneId: number) {
  const program = getVeritaProgram();
  const reviewer = getWalletProvider().publicKey!;
  const projectKey = new PublicKey(project);
  const client = program as unknown as { methods: { approveMilestone: () => { accounts: (accounts: Record<string, PublicKey>) => { rpc: () => Promise<string> } } } };
  return client.methods.approveMilestone().accounts({ reviewer, project: projectKey, milestone: milestoneAddress(projectKey, milestoneId) }).rpc();
}

export async function releaseMilestoneFunds(project: string, milestoneId: number, recipient: string) {
  const program = getVeritaProgram();
  const caller = getWalletProvider().publicKey!;
  const projectKey = new PublicKey(project);
  const [vault] = PublicKey.findProgramAddressSync([Buffer.from("vault"), projectKey.toBuffer()], new PublicKey(programId));
  const client = program as unknown as { methods: { releaseFunds: () => { accounts: (accounts: Record<string, PublicKey>) => { rpc: () => Promise<string> } } } };
  return client.methods.releaseFunds().accounts({ caller, project: projectKey, milestone: milestoneAddress(projectKey, milestoneId), vault, recipient: new PublicKey(recipient), systemProgram: SystemProgram.programId }).rpc();
}
