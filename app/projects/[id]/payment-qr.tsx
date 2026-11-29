import { headers } from "next/headers";
import { Keypair } from "@solana/web3.js";
import QRCode from "qrcode";
import PaymentStatus from "./payment-status";
import CopyEscrowAddressButton from "./copy-escrow-address-button";

export default async function PaymentQr({
  projectId,
  escrowAddress,
  amountLamports,
  initialReference,
}: {
  projectId: string;
  escrowAddress: string;
  amountLamports: string;
  initialReference?: string;
}) {
  const reference = initialReference || Keypair.generate().publicKey.toBase58();
  const requestHeaders = await headers();
  const forwardedHost = requestHeaders.get("x-forwarded-host")?.split(",")[0].trim();
  const requestHost = (forwardedHost || requestHeaders.get("host") || "localhost:3000").trim();
  const safeHost = /^(?:[a-z0-9.-]+|\[[0-9a-f:]+\])(?::[0-9]{1,5})?$/i.test(requestHost)
    ? requestHost
    : "localhost:3000";
  const forwardedProtocol = requestHeaders.get("x-forwarded-proto")?.split(",")[0].trim().toLowerCase();
  const localHost = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/i.test(safeHost);
  const requestOrigin = forwardedProtocol === "https" && !localHost
    ? `https://${safeHost}`
    : process.env.NEXT_PUBLIC_APP_URL;
  let requestUrl: URL | null = null;
  try {
    if (requestOrigin && new URL(requestOrigin).protocol === "https:") {
      requestUrl = new URL("/api/solana-pay/request", requestOrigin);
    }
  } catch {
    requestUrl = null;
  }
  if (requestUrl) {
    requestUrl.searchParams.set("projectId", projectId);
    requestUrl.searchParams.set("amountLamports", amountLamports);
    requestUrl.searchParams.set("reference", reference);
  }

  // A transaction request link must be HTTPS and URL-encoded when it has query parameters.
  const solanaPayUri = requestUrl ? `solana:${encodeURIComponent(requestUrl.toString())}` : null;
  const qrImage = solanaPayUri
    ? await QRCode.toDataURL(solanaPayUri, {
      errorCorrectionLevel: "Q",
      margin: 4,
      width: 320,
      color: { dark: "#111827", light: "#ffffff" },
    })
    : null;
  const amountSol = formatLamports(BigInt(amountLamports));

  return (
    <div className="paymentQr">
      {qrImage
        ? <img src={qrImage} width={320} height={320} alt={`Solana Pay request for ${amountSol} SOL`} />
        : <div className="paymentQrUnavailable">Secure payment requests are available on the deployed HTTPS site.</div>}
      <p>{qrImage
        ? `Scan with Phantom or tap below to prepare a ${amountSol} SOL contribution through the Verita escrow program.`
        : "Solana Pay requests require a secure HTTPS address."}</p>
      {solanaPayUri && <a className="paymentQrOpenLink" href={solanaPayUri}>Open payment request in a wallet</a>}
      <span>PROJECT ESCROW ADDRESS</span>
      <code>{escrowAddress}</code>
      <CopyEscrowAddressButton address={escrowAddress} />
      {qrImage && <PaymentStatus projectId={projectId} reference={reference} />}
    </div>
  );
}

function formatLamports(lamports: bigint) {
  const whole = lamports / BigInt(1_000_000_000);
  const fraction = (lamports % BigInt(1_000_000_000)).toString().padStart(9, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole.toString();
}
