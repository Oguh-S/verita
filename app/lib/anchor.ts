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
    name: "initializeProject", discriminator: [69, 126, 215, 37, 20, 60, 73, 235],
    accounts: [
      { name: "creator", writable: true, signer: true }, { name: "config" }, { name: "recipient" },
      { name: "project", writable: true }, { name: "vault" },
      { name: "systemProgram", address: "11111111111111111111111111111111" },
    ],
    args: [{ name: "projectId", type: "u64" }, { name: "targetAmount", type: "u64" }],
  }, {
    name: "createMilestone", discriminator: [239, 58, 201, 28, 40, 186, 173, 48],
    accounts: [
      { name: "creator", writable: true, signer: true }, { name: "project", writable: true },
      { name: "milestone", writable: true }, { name: "systemProgram", address: "11111111111111111111111111111111" },
    ],
    args: [{ name: "milestoneId", type: "u64" }, { name: "amount", type: "u64" }],
  }, {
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

export type OnChainMilestone = { sequence: number; amountLamports: number | string };

export async function initializeProjectEscrow(
  creatorAddress: string,
  recipientAddress: string,
  projectId: string,
  targetLamports: string,
  milestones: OnChainMilestone[],
) {
  if (!/^\d+$/.test(projectId) || BigInt(projectId) <= BigInt(0)) throw new Error("Invalid on-chain project identifier.");
  if (!/^\d+$/.test(targetLamports) || BigInt(targetLamports) <= BigInt(0)) throw new Error("Invalid funding target.");
  if (!milestones.length || milestones.length > 12) throw new Error("A project must have between 1 and 12 milestones to initialize escrow.");
  const program = getVeritaProgram();
  const creator = new PublicKey(creatorAddress);
  const recipient = new PublicKey(recipientAddress);
  const [config] = PublicKey.findProgramAddressSync([Buffer.from("config")], new PublicKey(programId));
  const projectIdBytes = Buffer.alloc(8);
  projectIdBytes.writeBigUInt64LE(BigInt(projectId));
  const [project] = PublicKey.findProgramAddressSync([Buffer.from("project"), creator.toBuffer(), projectIdBytes], new PublicKey(programId));
  const [vault] = PublicKey.findProgramAddressSync([Buffer.from("vault"), project.toBuffer()], new PublicKey(programId));
  const methods = program.methods as unknown as {
    initializeProject: (id: BN, amount: BN) => { accounts: (accounts: Record<string, PublicKey>) => { instruction: () => Promise<import("@solana/web3.js").TransactionInstruction> } };
    createMilestone: (id: BN, amount: BN) => { accounts: (accounts: Record<string, PublicKey>) => { instruction: () => Promise<import("@solana/web3.js").TransactionInstruction> } };
  };
  const initializeInstruction = await methods.initializeProject(new BN(projectId), new BN(targetLamports))
    .accounts({ creator, config, recipient, project, vault, systemProgram: SystemProgram.programId }).instruction();
  const instructions = [initializeInstruction];
  for (const milestone of milestones) {
    const idBytes = Buffer.alloc(8);
    idBytes.writeBigUInt64LE(BigInt(milestone.sequence));
    const [milestoneAddress] = PublicKey.findProgramAddressSync([Buffer.from("milestone"), project.toBuffer(), idBytes], new PublicKey(programId));
    const amount = milestone.amountLamports.toString();
    if (!/^\d+$/.test(amount) || BigInt(amount) <= BigInt(0)) throw new Error("Milestone amounts must be positive lamports.");
    const instruction = await methods.createMilestone(new BN(milestone.sequence), new BN(amount))
      .accounts({ creator, project, milestone: milestoneAddress, systemProgram: SystemProgram.programId }).instruction();
    instructions.push(instruction);
  }
  const { Transaction } = await import("@solana/web3.js");
  const transaction = new Transaction().add(...instructions);
  if (!program.provider.sendAndConfirm) throw new Error("The connected wallet cannot submit escrow initialization transactions.");
  const signature = await program.provider.sendAndConfirm(transaction, [], { commitment: "confirmed" });
  return { signature, projectAddress: project.toBase58(), projectId };
}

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
