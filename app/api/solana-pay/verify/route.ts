import { Connection, PublicKey } from "@solana/web3.js";
import { NextRequest, NextResponse } from "next/server";
import { getTrustedSupabaseServerClient } from "@/lib/supabase-server";
import { DEVNET_RPC_URL } from "@/lib/solana-network";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROGRAM_ID = new PublicKey(process.env.NEXT_PUBLIC_VERITA_PROGRAM_ID || "5N9TjU88VXTxh8X2pDjunnkpjSqcDzQvqQnhnCBm8pMP");
const MEMO_PROGRAM_ID = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
const CONTRIBUTE_DISCRIMINATOR = Uint8Array.from([82, 33, 68, 131, 32, 0, 205, 95]);

function decodeBase58(value: string) {
  const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let number = BigInt(0);
  for (const character of value) {
    const digit = alphabet.indexOf(character);
    if (digit < 0) throw new Error("Invalid transaction data.");
    number = number * BigInt(58) + BigInt(digit);
  }
  const bytes: number[] = [];
  while (number > BigInt(0)) {
    bytes.unshift(Number(number & BigInt(255)));
    number >>= BigInt(8);
  }
  for (const character of value) {
    if (character !== "1") break;
    bytes.unshift(0);
  }
  return Uint8Array.from(bytes);
}

function instructionData(value: string | Uint8Array) {
  return typeof value === "string" ? decodeBase58(value) : value;
}

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: NextRequest) {
  const projectId = request.nextUrl.searchParams.get("projectId") || "";
  const referenceText = request.nextUrl.searchParams.get("reference") || "";
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) return json({ error: "Invalid project.", status: "failed" }, 400);

  let reference: PublicKey;
  try { reference = new PublicKey(referenceText); } catch { return json({ error: "Invalid payment reference.", status: "failed" }, 400); }
  const supabase = getTrustedSupabaseServerClient();
  if (!supabase) return json({ error: "Payment verification is not configured.", status: "failed" }, 503);

  try {
    const { data: project, error } = await supabase.from("projects")
      .select("id,on_chain_address,funding_goal_lamports")
      .eq("id", projectId)
      .maybeSingle();
    if (error || !project?.on_chain_address) return json({ error: "Project escrow was not found.", status: "failed" }, 404);

    const connection = new Connection(DEVNET_RPC_URL, "confirmed");
    const matches = await connection.getSignaturesForAddress(reference, { limit: 10 }, "confirmed");
    for (const entry of matches) {
      if (entry.err) continue;
      const transaction = await connection.getTransaction(entry.signature, {
        commitment: "confirmed",
        maxSupportedTransactionVersion: 0,
      });
      if (!transaction || transaction.meta?.err) continue;
      const message = transaction.transaction.message;
      const keys = "getAccountKeys" in message
        ? message.getAccountKeys({ accountKeysFromLookups: transaction.meta?.loadedAddresses })
        : message;
      const accountKeys = Array.from({ length: keys.length }, (_, index) => keys.get(index) ?? PublicKey.default);
      const referenceIndex = accountKeys.findIndex((key) => key.equals(reference));
      if (referenceIndex < 0) continue;

      const hasReferenceMemo = message.compiledInstructions.some((instruction) => {
        if (!accountKeys[instruction.programIdIndex]?.equals(MEMO_PROGRAM_ID)) return false;
        return instruction.accountKeyIndexes.includes(referenceIndex);
      });
      if (!hasReferenceMemo) continue;

      const expectedProject = new PublicKey(project.on_chain_address);
      const [vault] = PublicKey.findProgramAddressSync([Buffer.from("vault"), expectedProject.toBuffer()], PROGRAM_ID);
      const instruction = message.compiledInstructions.find((item) => {
        if (!accountKeys[item.programIdIndex]?.equals(PROGRAM_ID) || item.accountKeyIndexes.length < 5) return false;
        const instructionAccounts = item.accountKeyIndexes.map((index) => accountKeys[index]);
        const data = instructionData(item.data);
        return data.length === 16
          && CONTRIBUTE_DISCRIMINATOR.every((byte, index) => data[index] === byte)
          && instructionAccounts[1]?.equals(expectedProject)
          && instructionAccounts[3]?.equals(vault);
      });
      if (!instruction) continue;

      const instructionAccounts = instruction.accountKeyIndexes.map((index) => accountKeys[index]);
      const donor = instructionAccounts[0];
      const [receipt] = PublicKey.findProgramAddressSync(
        [Buffer.from("contribution"), expectedProject.toBuffer(), donor.toBuffer()],
        PROGRAM_ID,
      );
      if (!instructionAccounts[2]?.equals(receipt)) continue;
      const donorIndex = accountKeys.findIndex((key) => key.equals(donor));
      if (donorIndex < 0 || !message.isAccountSigner(donorIndex)) continue;

      const data = instructionData(instruction.data);
      const amount = Buffer.from(data.slice(8, 16)).readBigUInt64LE();
      if (amount <= BigInt(0) || amount > BigInt(project.funding_goal_lamports)) continue;

      const { data: profile } = await supabase.from("profiles")
        .select("id")
        .eq("wallet_address", donor.toBase58())
        .maybeSingle();
      if (!profile) return json({ status: "unlinked", error: "Link this wallet to a Verita account before contributing." }, 403);

      const { data: existing } = await supabase.from("contributions")
        .select("id,amount_lamports,transaction_signature,verified_at")
        .eq("transaction_signature", entry.signature)
        .maybeSingle();
      if (existing) return json({ status: "confirmed", signature: entry.signature, contribution: existing });

      const { data: contribution, error: insertError } = await supabase.from("contributions").insert({
        project_id: project.id,
        contributor_id: profile.id,
        amount_lamports: amount.toString(),
        transaction_signature: entry.signature,
        verified_at: new Date().toISOString(),
      }).select("id,amount_lamports,transaction_signature,verified_at").single();
      if (insertError) {
        if (/duplicate|unique/i.test(insertError.message)) return json({ status: "confirmed", signature: entry.signature });
        return json({ error: "The confirmed payment could not be added to the project record.", status: "failed" }, 500);
      }
      return json({ status: "confirmed", signature: entry.signature, contribution });
    }
    return json({ status: "pending" });
  } catch {
    return json({ error: "Devnet payment verification is temporarily unavailable.", status: "failed" }, 502);
  }
}
