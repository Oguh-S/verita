import { createClient } from "@supabase/supabase-js";
import { Connection, PublicKey } from "@solana/web3.js";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

function decodeBase58(value: string) {
  const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let number = BigInt(0);
  for (const character of value) {
    const digit = alphabet.indexOf(character);
    if (digit < 0) throw new Error("Invalid base58 data");
    number = number * BigInt(58) + BigInt(digit);
  }
  const bytes: number[] = [];
  while (number > BigInt(0)) { bytes.unshift(Number(number & BigInt(255))); number >>= BigInt(8); }
  for (const character of value) { if (character !== "1") break; bytes.unshift(0); }
  return Uint8Array.from(bytes);
}

function readU64(bytes: Uint8Array, offset: number) {
  return Buffer.from(bytes.slice(offset, offset + 8)).readBigUInt64LE();
}

const initializeDiscriminator = [69, 126, 215, 37, 20, 60, 73, 235];
const milestoneDiscriminator = [239, 58, 201, 28, 40, 186, 173, 48];

export async function POST(request: NextRequest) {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return NextResponse.json({ error: "Sign in to initialize project escrow." }, { status: 401 });
  let body: { projectId?: unknown; onChainProjectId?: unknown; signature?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (typeof body.projectId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.projectId)
    || typeof body.onChainProjectId !== "string" || !/^\d{1,20}$/.test(body.onChainProjectId)
    || typeof body.signature !== "string" || !/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(body.signature)) {
    return NextResponse.json({ error: "Project, on-chain identifier, and transaction signature are required." }, { status: 400 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const programIdValue = process.env.NEXT_PUBLIC_VERITA_PROGRAM_ID;
  if (!url || !publishableKey || !serviceKey || !programIdValue) return NextResponse.json({ error: "Escrow initialization is not configured." }, { status: 503 });
  let onChainId: bigint;
  try { onChainId = BigInt(body.onChainProjectId); } catch { return NextResponse.json({ error: "Invalid on-chain project identifier." }, { status: 400 }); }
  if (onChainId <= BigInt(0) || onChainId > BigInt("18446744073709551615")) return NextResponse.json({ error: "On-chain project identifier is outside the u64 range." }, { status: 400 });

  const auth = createClient(url, publishableKey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
  const { data: { user }, error: authError } = await auth.auth.getUser(token);
  if (authError || !user) return NextResponse.json({ error: "Your session is invalid or expired." }, { status: 401 });
  const trusted = createClient(url, serviceKey, { auth: { persistSession: false } });
  const [{ data: project }, { data: profile }] = await Promise.all([
    trusted.from("projects").select("id,creator_id,status,funding_goal_lamports,recipient_wallet,on_chain_address,on_chain_project_id,on_chain_init_signature,milestones(sequence,amount_lamports)").eq("id", body.projectId).maybeSingle(),
    trusted.from("profiles").select("wallet_address").eq("id", user.id).maybeSingle(),
  ]);
  if (!project || project.creator_id !== user.id) return NextResponse.json({ error: "Project not found or not owned by your account." }, { status: 404 });
  if (!profile?.wallet_address) return NextResponse.json({ error: "Link and verify your creator wallet in Profile first." }, { status: 409 });
  if (project.status !== "approved" && !(project.status === "funding" && project.on_chain_init_signature === body.signature)) {
    return NextResponse.json({ error: "A reviewer must approve this project before escrow initialization." }, { status: 409 });
  }
  if (project.on_chain_address && project.on_chain_init_signature === body.signature) {
    return NextResponse.json({ projectAddress: project.on_chain_address, status: "funding" });
  }
  if (project.on_chain_address || project.on_chain_project_id !== null) return NextResponse.json({ error: "Escrow is already initialized for this project." }, { status: 409 });

  try {
    const creator = new PublicKey(profile.wallet_address);
    const recipient = new PublicKey(project.recipient_wallet);
    const programId = new PublicKey(programIdValue);
    const idBytes = Buffer.alloc(8); idBytes.writeBigUInt64LE(onChainId);
    const [config] = PublicKey.findProgramAddressSync([Buffer.from("config")], programId);
    const [projectAddress] = PublicKey.findProgramAddressSync([Buffer.from("project"), creator.toBuffer(), idBytes], programId);
    const [vault] = PublicKey.findProgramAddressSync([Buffer.from("vault"), projectAddress.toBuffer()], programId);
    const connection = new Connection(process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com", "confirmed");
    const tx = await connection.getTransaction(body.signature, { commitment: "confirmed", maxSupportedTransactionVersion: 0 });
    if (!tx) return NextResponse.json({ error: "Initialization transaction is not confirmed yet. Retry shortly." }, { status: 202 });
    if (tx.meta?.err) return NextResponse.json({ error: "The Solana initialization transaction failed." }, { status: 422 });
    const message = tx.transaction.message;
    const keyList = "getAccountKeys" in message ? message.getAccountKeys({ accountKeysFromLookups: tx.meta?.loadedAddresses }) : message;
    const accountKeys = Array.from({ length: keyList.length }, (_, index) => keyList.get(index) ?? PublicKey.default);
    const instructions = message.compiledInstructions.map((ix) => ({
      program: accountKeys[ix.programIdIndex],
      accounts: ix.accountKeyIndexes.map((index) => accountKeys[index]),
      data: typeof ix.data === "string" ? decodeBase58(ix.data) : ix.data,
    })).filter((ix) => ix.program.equals(programId));
    const init = instructions.find((ix) => ix.data.length === 24 && initializeDiscriminator.every((byte, index) => ix.data[index] === byte));
    if (!init || init.accounts.length < 5 || !init.accounts[0].equals(creator) || !init.accounts[1].equals(config)
      || !init.accounts[2].equals(recipient) || !init.accounts[3].equals(projectAddress) || !init.accounts[4].equals(vault)
      || readU64(init.data, 8) !== onChainId || readU64(init.data, 16) !== BigInt(project.funding_goal_lamports)) {
      return NextResponse.json({ error: "Transaction does not initialize this approved project with its recorded budget and recipient." }, { status: 422 });
    }
    const milestoneRows = (project.milestones || []).slice().sort((a, b) => Number(a.sequence) - Number(b.sequence));
    if (!milestoneRows.length || milestoneRows.length > 12 || instructions.length !== milestoneRows.length + 1) {
      return NextResponse.json({ error: "Transaction does not initialize the complete approved milestone plan." }, { status: 422 });
    }
    for (const [index, row] of milestoneRows.entries()) {
      const milestoneIx = instructions.find((ix) => ix.data.length === 24 && milestoneDiscriminator.every((byte, byteIndex) => ix.data[byteIndex] === byte) && readU64(ix.data, 8) === BigInt(row.sequence));
      const sequenceBytes = Buffer.alloc(8); sequenceBytes.writeBigUInt64LE(BigInt(row.sequence));
      const [milestoneAddress] = PublicKey.findProgramAddressSync([Buffer.from("milestone"), projectAddress.toBuffer(), sequenceBytes], programId);
      if (!milestoneIx || milestoneIx.accounts.length < 3 || !milestoneIx.accounts[0].equals(creator) || !milestoneIx.accounts[1].equals(projectAddress)
        || !milestoneIx.accounts[2].equals(milestoneAddress) || readU64(milestoneIx.data, 16) !== BigInt(row.amount_lamports)) {
        return NextResponse.json({ error: `Transaction does not create approved milestone ${index + 1} with its recorded allocation.` }, { status: 422 });
      }
    }
    const creatorIndex = accountKeys.findIndex((key) => key.equals(creator));
    if (creatorIndex < 0 || !message.isAccountSigner(creatorIndex)) return NextResponse.json({ error: "The linked creator wallet did not sign initialization." }, { status: 422 });

    const { data: updated, error } = await trusted.from("projects").update({
      on_chain_project_id: body.onChainProjectId,
      on_chain_address: projectAddress.toBase58(),
      on_chain_init_signature: body.signature,
      status: "funding",
    }).eq("id", project.id).eq("status", "approved").is("on_chain_address", null).select("id").maybeSingle();
    if (error || !updated) return NextResponse.json({ error: "Escrow was initialized, but the project record could not be synchronized." }, { status: 500 });
    return NextResponse.json({ projectAddress: projectAddress.toBase58(), status: "funding" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to verify escrow initialization against Solana." }, { status: 502 });
  }
}
