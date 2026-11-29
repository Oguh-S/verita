import { Connection, PublicKey, SystemProgram, Transaction, TransactionInstruction } from "@solana/web3.js";
import { NextRequest, NextResponse } from "next/server";
import { getTrustedSupabaseServerClient } from "@/lib/supabase-server";
import { DEVNET_RPC_URL } from "@/lib/solana-network";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROGRAM_ID = process.env.NEXT_PUBLIC_VERITA_PROGRAM_ID || "5N9TjU88VXTxh8X2pDjunnkpjSqcDzQvqQnhnCBm8pMP";
const MEMO_PROGRAM_ID = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
const CONTRIBUTE_DISCRIMINATOR = Buffer.from([82, 33, 68, 131, 32, 0, 205, 95]);
const MAX_U64 = (BigInt(1) << BigInt(64)) - BigInt(1);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
  "Cache-Control": "no-store",
};

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: corsHeaders });
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

function parseRequest(request: NextRequest) {
  const projectId = request.nextUrl.searchParams.get("projectId") || "";
  const amountText = request.nextUrl.searchParams.get("amountLamports") || "";
  const referenceText = request.nextUrl.searchParams.get("reference") || "";
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) throw new Error("Invalid project.");
  if (!/^\d+$/.test(amountText)) throw new Error("Invalid contribution amount.");
  const amount = BigInt(amountText);
  if (amount <= BigInt(0) || amount > MAX_U64) throw new Error("Contribution amount is outside the allowed range.");
  const reference = new PublicKey(referenceText);
  return { projectId, amount, reference };
}

async function loadProject(projectId: string) {
  const supabase = getTrustedSupabaseServerClient();
  if (!supabase) throw new Error("Payment requests are not configured.");
  const { data, error } = await supabase.from("projects")
    .select("id,title,status,on_chain_address,funding_goal_lamports,contributions(amount_lamports,verified_at)")
    .eq("id", projectId)
    .maybeSingle();
  if (error || !data) throw new Error("Project not found.");
  if (data.status !== "funding" || !data.on_chain_address) throw new Error("This project is not accepting contributions.");
  const raised = (data.contributions || [])
    .filter((item) => item.verified_at)
    .reduce((total, item) => total + BigInt(item.amount_lamports), BigInt(0));
  const remaining = BigInt(data.funding_goal_lamports) - raised;
  if (remaining <= BigInt(0)) throw new Error("This project has reached its funding goal.");
  return { project: data, remaining };
}

function formatSol(lamports: bigint) {
  const whole = lamports / BigInt(1_000_000_000);
  const fraction = (lamports % BigInt(1_000_000_000)).toString().padStart(9, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole.toString();
}

function statusFor(error: unknown) {
  const message = error instanceof Error ? error.message : "Unable to prepare the contribution.";
  if (message.includes("not configured")) return 503;
  if (message.includes("not found")) return 404;
  if (message.includes("not accepting") || message.includes("funding goal")) return 409;
  if (message.includes("Invalid") || message.includes("outside")) return 400;
  return 502;
}

export async function GET(request: NextRequest) {
  try {
    const { projectId } = parseRequest(request);
    await loadProject(projectId);
    const origin = request.nextUrl.origin;
    return json({ label: "Verita", icon: new URL("/icon.png", origin).toString() });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Invalid payment request." }, statusFor(error));
  }
}

export async function POST(request: NextRequest) {
  try {
    const { projectId, amount, reference } = parseRequest(request);
    let body: { account?: unknown };
    try { body = await request.json(); } catch { return json({ error: "Invalid wallet request." }, 400); }
    if (typeof body.account !== "string") return json({ error: "Wallet account is required." }, 400);

    let donor: PublicKey;
    try { donor = new PublicKey(body.account); } catch { return json({ error: "Wallet account is invalid." }, 400); }

    const { project, remaining } = await loadProject(projectId);
    if (amount > remaining) return json({ error: "This payment request exceeds the remaining project goal. Reload the page to scan an updated amount." }, 409);

    const supabase = getTrustedSupabaseServerClient();
    if (!supabase) return json({ error: "Payment requests are not configured." }, 503);
    const { data: profile, error: profileError } = await supabase.from("profiles")
      .select("id")
      .eq("wallet_address", donor.toBase58())
      .maybeSingle();
    if (profileError || !profile) return json({ error: "Link this wallet to a Verita account before contributing." }, 403);

    const program = new PublicKey(PROGRAM_ID);
    const projectAddress = new PublicKey(project.on_chain_address);
    const [receipt] = PublicKey.findProgramAddressSync(
      [Buffer.from("contribution"), projectAddress.toBuffer(), donor.toBuffer()],
      program,
    );
    const [vault] = PublicKey.findProgramAddressSync([Buffer.from("vault"), projectAddress.toBuffer()], program);

    const amountData = Buffer.alloc(16);
    CONTRIBUTE_DISCRIMINATOR.copy(amountData, 0);
    amountData.writeBigUInt64LE(amount, 8);
    const memo = new TransactionInstruction({
      programId: MEMO_PROGRAM_ID,
      keys: [{ pubkey: reference, isSigner: false, isWritable: false }],
      data: Buffer.from(`Verita contribution ${projectId}`, "utf8"),
    });
    const contribute = new TransactionInstruction({
      programId: program,
      keys: [
        { pubkey: donor, isSigner: true, isWritable: true },
        { pubkey: projectAddress, isSigner: false, isWritable: true },
        { pubkey: receipt, isSigner: false, isWritable: true },
        { pubkey: vault, isSigner: false, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ],
      data: amountData,
    });

    const connection = new Connection(DEVNET_RPC_URL, "confirmed");
    const { blockhash } = await connection.getLatestBlockhash("confirmed");
    const transaction = new Transaction({ feePayer: donor, recentBlockhash: blockhash }).add(memo, contribute);
    const serialized = transaction.serialize({ requireAllSignatures: false, verifySignatures: false }).toString("base64");
    const redirect = new URL(`/projects/${projectId}`, request.nextUrl.origin);
    redirect.searchParams.set("paymentReference", reference.toBase58());
    redirect.hash = "contribute";
    return json({
      transaction: serialized,
      message: `Contribute ${formatSol(amount)} SOL to ${project.title}`.slice(0, 80),
      redirect: redirect.toString(),
    });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unable to prepare the contribution." }, statusFor(error));
  }
}
