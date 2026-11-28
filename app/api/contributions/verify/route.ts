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

const contributeDiscriminator = Uint8Array.from([82, 33, 68, 131, 32, 0, 205, 95]);

export async function POST(request: NextRequest) {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return NextResponse.json({ error: "Sign in to verify your contribution." }, { status: 401 });
  let body: { projectId?: unknown; signature?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (typeof body.projectId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.projectId) || typeof body.signature !== "string" || !/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(body.signature)) {
    return NextResponse.json({ error: "A project ID and transaction signature are required." }, { status: 400 });
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const programId = process.env.NEXT_PUBLIC_VERITA_PROGRAM_ID;
  if (!supabaseUrl || !publicKey || !serviceKey || !programId) return NextResponse.json({ error: "Contribution verification is not configured." }, { status: 503 });
  const auth = createClient(supabaseUrl, publicKey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
  const { data: { user }, error: authError } = await auth.auth.getUser(token);
  if (authError || !user) return NextResponse.json({ error: "Your session is invalid or expired." }, { status: 401 });
  const trusted = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const [{ data: project }, { data: profile }] = await Promise.all([
    trusted.from("projects").select("id,status,on_chain_address,funding_goal_lamports").eq("id", body.projectId).maybeSingle(),
    trusted.from("profiles").select("wallet_address").eq("id", user.id).maybeSingle(),
  ]);
  if (!project || project.status !== "funding" || !project.on_chain_address) return NextResponse.json({ error: "This project is not configured for on-chain funding." }, { status: 409 });
  if (!profile?.wallet_address) return NextResponse.json({ error: "Verify and link your wallet in Profile before contributing." }, { status: 409 });

  try {
    const connection = new Connection(process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com", "confirmed");
    const tx = await connection.getTransaction(body.signature, { commitment: "confirmed", maxSupportedTransactionVersion: 0 });
    if (!tx) return NextResponse.json({ error: "Transaction is not confirmed yet. Retry verification shortly." }, { status: 202 });
    if (tx.meta?.err) return NextResponse.json({ error: "The Solana transaction failed." }, { status: 422 });
    const message = tx.transaction.message;
    const keys = "getAccountKeys" in message
      ? message.getAccountKeys({ accountKeysFromLookups: tx.meta?.loadedAddresses })
      : message;
    const accountKeys = Array.from({ length: keys.length }, (_, index) => keys.get(index) ?? PublicKey.default);
    const expectedProject = new PublicKey(project.on_chain_address);
    const donor = new PublicKey(profile.wallet_address);
    const program = new PublicKey(programId);
    const [receipt] = PublicKey.findProgramAddressSync([Buffer.from("contribution"), expectedProject.toBuffer(), donor.toBuffer()], program);
    const [vault] = PublicKey.findProgramAddressSync([Buffer.from("vault"), expectedProject.toBuffer()], program);
    const matchingInstruction = message.compiledInstructions.find((instruction) => {
      const instructionProgram = accountKeys[instruction.programIdIndex];
      if (!instructionProgram?.equals(program) || instruction.accountKeyIndexes.length < 4) return false;
      const instructionAccounts = instruction.accountKeyIndexes.map((index) => accountKeys[index]);
      const data = typeof instruction.data === "string" ? decodeBase58(instruction.data) : instruction.data;
      return data.length === 16 && contributeDiscriminator.every((byte, index) => data[index] === byte)
        && instructionAccounts[0]?.equals(donor)
        && instructionAccounts[1]?.equals(expectedProject)
        && instructionAccounts[2]?.equals(receipt)
        && instructionAccounts[3]?.equals(vault);
    });
    if (!matchingInstruction) return NextResponse.json({ error: "This transaction does not contain the expected Verita contribution." }, { status: 422 });
    const amountData = typeof matchingInstruction.data === "string" ? decodeBase58(matchingInstruction.data) : matchingInstruction.data;
    const amount = Buffer.from(amountData.slice(8, 16)).readBigUInt64LE();
    if (amount <= BigInt(0) || amount > BigInt(project.funding_goal_lamports)) return NextResponse.json({ error: "Contribution amount is outside the project funding bounds." }, { status: 422 });
    const donorIndex = accountKeys.findIndex((key) => key.equals(donor));
    if (donorIndex < 0 || !message.isAccountSigner(donorIndex)) return NextResponse.json({ error: "The contributing wallet did not sign this transaction." }, { status: 422 });

    const { data: contribution, error } = await trusted.from("contributions").insert({
      project_id: project.id,
      contributor_id: user.id,
      amount_lamports: amount.toString(),
      transaction_signature: body.signature,
      verified_at: new Date().toISOString(),
    }).select("id,amount_lamports,transaction_signature,verified_at").single();
    if (error) {
      if (/duplicate|unique/i.test(error.message)) return NextResponse.json({ error: "This transaction has already been recorded." }, { status: 409 });
      return NextResponse.json({ error: "The transaction was verified but its record could not be saved." }, { status: 500 });
    }
    return NextResponse.json({ contribution }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to verify the Solana transaction. Retry after the network is available." }, { status: 502 });
  }
}
