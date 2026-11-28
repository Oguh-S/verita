import { createPublicKey, verify } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return NextResponse.json({ error: "Sign in before linking a wallet." }, { status: 401 });
  let body: { wallet?: unknown; timestamp?: unknown; signature?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (typeof body.wallet !== "string" || typeof body.timestamp !== "number" || typeof body.signature !== "string") {
    return NextResponse.json({ error: "Wallet, timestamp, and signature are required." }, { status: 400 });
  }
  if (Math.abs(Date.now() - body.timestamp) > 5 * 60 * 1000) return NextResponse.json({ error: "Wallet proof expired. Try again." }, { status: 400 });

  let wallet: PublicKey;
  let signature: Buffer;
  try {
    wallet = new PublicKey(body.wallet);
    signature = Buffer.from(body.signature, "base64");
    if (signature.length !== 64) throw new Error("Invalid signature length");
  } catch { return NextResponse.json({ error: "Wallet or signature is invalid." }, { status: 400 }); }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !publicKey || !serviceKey) return NextResponse.json({ error: "Wallet linking is not configured." }, { status: 503 });
  const authClient = createClient(supabaseUrl, publicKey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
  const { data: { user }, error } = await authClient.auth.getUser(token);
  if (error || !user) return NextResponse.json({ error: "Your session is invalid or expired." }, { status: 401 });

  const message = Buffer.from(`Verita wallet binding\nuser:${user.id}\ntime:${body.timestamp}`, "utf8");
  const spki = Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), wallet.toBuffer()]);
  const key = createPublicKey({ key: spki, format: "der", type: "spki" });
  if (!verify(null, message, key, signature)) return NextResponse.json({ error: "Wallet signature could not be verified." }, { status: 401 });

  const trusted = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { error: updateError } = await trusted.from("profiles").update({ wallet_address: wallet.toBase58() }).eq("id", user.id);
  if (updateError) {
    const conflict = /duplicate|unique/i.test(updateError.message);
    return NextResponse.json({ error: conflict ? "That wallet is already linked to another account." : "Unable to save the verified wallet." }, { status: conflict ? 409 : 500 });
  }
  return NextResponse.json({ wallet: wallet.toBase58() }, { headers: { "Cache-Control": "no-store" } });
}
