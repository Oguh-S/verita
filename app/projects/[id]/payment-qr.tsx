import { headers } from "next/headers";
import { Keypair } from "@solana/web3.js";
import QRCode from "qrcode";
import PaymentStatus from "./payment-status";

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
  const protocol = forwardedProtocol === "http" || forwardedProtocol === "https"
    ? forwardedProtocol
    : localHost ? "http" : "https";
  const requestUrl = new URL("/api/solana-pay/request", `${protocol}://${safeHost}`);
  requestUrl.searchParams.set("projectId", projectId);
  requestUrl.searchParams.set("amountLamports", amountLamports);
  requestUrl.searchParams.set("reference", reference);

  // Solana Pay transaction requests must point to an HTTPS endpoint.
  const qrImage = protocol === "https"
    ? await QRCode.toDataURL(`solana:${encodeURIComponent(requestUrl.toString())}`, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 224,
    })
    : null;
  const amountSol = formatLamports(BigInt(amountLamports));

  return (
    <div className="paymentQr">
      {qrImage
        ? <img src={qrImage} width={224} height={224} alt={`Phantom Solana Pay request for ${amountSol} SOL`} />
        : <div className="paymentQrUnavailable">Open the deployed HTTPS page to scan this payment with Phantom.</div>}
      <p>{qrImage
        ? `Scan with Phantom to contribute ${amountSol} SOL through the Verita program.`
        : "Phantom payment requests require a secure HTTPS address."}</p>
      <span>PROJECT ESCROW ADDRESS</span>
      <code>{escrowAddress}</code>
      {qrImage && <PaymentStatus projectId={projectId} reference={reference} />}
    </div>
  );
}

function formatLamports(lamports: bigint) {
  const whole = lamports / BigInt(1_000_000_000);
  const fraction = (lamports % BigInt(1_000_000_000)).toString().padStart(9, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole.toString();
}
