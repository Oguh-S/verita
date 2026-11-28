import { createClient } from "@supabase/supabase-js";
import { Connection, PublicKey, SystemProgram } from "@solana/web3.js";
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

const actions = {
  approve: { discriminator: [145, 85, 92, 60, 50, 130, 219, 106], accountCount: 3 },
  release: { discriminator: [225, 88, 91, 108, 126, 52, 2, 26], accountCount: 6 },
};

export async function POST(request: NextRequest) {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return NextResponse.json({ error: "Sign in to record a milestone action." }, { status: 401 });
  let body: { milestoneId?: unknown; action?: unknown; signature?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (typeof body.milestoneId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.milestoneId)
    || (body.action !== "approve" && body.action !== "release") || typeof body.signature !== "string"
    || !/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(body.signature)) return NextResponse.json({ error: "Milestone, action, and transaction signature are required." }, { status: 400 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const programValue = process.env.NEXT_PUBLIC_VERITA_PROGRAM_ID;
  if (!url || !publishableKey || !serviceKey || !programValue) return NextResponse.json({ error: "Milestone verification is not configured." }, { status: 503 });
  const auth = createClient(url, publishableKey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
  const { data: { user }, error: authError } = await auth.auth.getUser(token);
  if (authError || !user) return NextResponse.json({ error: "Your session is invalid or expired." }, { status: 401 });
  const trusted = createClient(url, serviceKey, { auth: { persistSession: false } });
  const [{ data: profile }, { data: milestone }] = await Promise.all([
    trusted.from("profiles").select("role,wallet_address").eq("id", user.id).maybeSingle(),
    trusted.from("milestones").select("id,project_id,sequence,status,projects!inner(id,on_chain_address,recipient_wallet,status)").eq("id", body.milestoneId).maybeSingle(),
  ]);
  if (!profile || !["reviewer", "admin"].includes(profile.role)) return NextResponse.json({ error: "Only a reviewer or administrator can record milestone actions." }, { status: 403 });
  if (!profile.wallet_address) return NextResponse.json({ error: "Link and verify your Solana wallet in Profile first." }, { status: 409 });
  if (!milestone) return NextResponse.json({ error: "Milestone not found." }, { status: 404 });
  const project = Array.isArray(milestone.projects) ? milestone.projects[0] : milestone.projects;
  if (!project?.on_chain_address || project.status !== "funding") return NextResponse.json({ error: "Project escrow is not active." }, { status: 409 });
  if (body.action === "approve" && milestone.status !== "submitted" && milestone.status !== "approved") return NextResponse.json({ error: "The creator must submit milestone evidence before review." }, { status: 409 });
  if (body.action === "release" && milestone.status !== "approved") return NextResponse.json({ error: "Two verified reviewer approvals are required before release." }, { status: 409 });

  try {
    const reviewer = new PublicKey(profile.wallet_address);
    const projectKey = new PublicKey(project.on_chain_address);
    const recipient = new PublicKey(project.recipient_wallet);
    const program = new PublicKey(programValue);
    const [vault] = PublicKey.findProgramAddressSync([Buffer.from("vault"), projectKey.toBuffer()], program);
    const sequenceBytes = Buffer.alloc(8); sequenceBytes.writeBigUInt64LE(BigInt(milestone.sequence));
    const [milestoneKey] = PublicKey.findProgramAddressSync([Buffer.from("milestone"), projectKey.toBuffer(), sequenceBytes], program);
    const connection = new Connection(process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com", "confirmed");
    const tx = await connection.getTransaction(body.signature, { commitment: "confirmed", maxSupportedTransactionVersion: 0 });
    if (!tx) return NextResponse.json({ error: "Transaction is not confirmed yet. Retry shortly." }, { status: 202 });
    if (tx.meta?.err) return NextResponse.json({ error: "The Solana transaction failed." }, { status: 422 });
    const message = tx.transaction.message;
    const keyList = "getAccountKeys" in message ? message.getAccountKeys({ accountKeysFromLookups: tx.meta?.loadedAddresses }) : message;
    const keys = Array.from({ length: keyList.length }, (_, index) => keyList.get(index) ?? PublicKey.default);
    const expected = actions[body.action];
    const dataKey = body.action === "approve" ? "approve" : "release";
    const ix = message.compiledInstructions.map((item) => ({
      programId: keys[item.programIdIndex],
      accounts: item.accountKeyIndexes.map((index) => keys[index]),
      data: typeof item.data === "string" ? decodeBase58(item.data) : item.data,
    })).find((item) => item.programId.equals(program) && item.data.length === 8 && expected.discriminator.every((value, index) => item.data[index] === value));
    if (!ix || ix.accounts.length < expected.accountCount || !ix.accounts[0].equals(reviewer) || !ix.accounts[1].equals(projectKey) || !ix.accounts[2].equals(milestoneKey)) return NextResponse.json({ error: "Transaction does not match the expected reviewer action for this milestone." }, { status: 422 });
    if (body.action === "release" && (!ix.accounts[3].equals(vault) || !ix.accounts[4].equals(recipient) || !ix.accounts[5].equals(SystemProgram.programId))) return NextResponse.json({ error: "Release transaction accounts do not match this project's escrow and recipient." }, { status: 422 });
    const signerIndex = keys.findIndex((key) => key.equals(reviewer));
    if (signerIndex < 0 || !message.isAccountSigner(signerIndex)) return NextResponse.json({ error: "The linked reviewer wallet did not sign the transaction." }, { status: 422 });

    if (body.action === "approve") {
      const { error } = await trusted.from("reviewer_decisions").insert({ project_id: milestone.project_id, milestone_id: milestone.id, reviewer_id: user.id, decision: "approved", transaction_signature: body.signature });
      if (error) return NextResponse.json({ error: /duplicate|unique/i.test(error.message) ? "This reviewer has already voted on the milestone." : "Verified approval could not be saved." }, { status: /duplicate|unique/i.test(error.message) ? 409 : 500 });
      const { count } = await trusted.from("reviewer_decisions").select("id", { count: "exact", head: true }).eq("milestone_id", milestone.id).eq("decision", "approved");
      if ((count || 0) >= 2) await trusted.from("milestones").update({ status: "approved" }).eq("id", milestone.id).eq("status", "submitted");
      return NextResponse.json({ approvals: count || 1, thresholdReached: (count || 0) >= 2 });
    }
    const { data: updated, error } = await trusted.from("milestones").update({ status: "released", release_signature: body.signature }).eq("id", milestone.id).eq("status", "approved").select("id").maybeSingle();
    if (error || !updated) return NextResponse.json({ error: "Release was verified on-chain but the project record could not be synchronized." }, { status: 500 });
    return NextResponse.json({ released: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to verify the milestone transaction against Solana." }, { status: 502 });
  }
}
