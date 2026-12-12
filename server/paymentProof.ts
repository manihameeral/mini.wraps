import fs from "node:fs";
import path from "node:path";

const OWNER = process.env.ORDER_NOTIFY_EMAIL || "manihameeral@gmail.com";
const DIR = path.join(process.cwd(), "data", "payment-proofs");

export type PaymentProofBody = {
  orderId?: string;
  method?: string;
  amount?: string;
  name?: string;
  email?: string;
  phone?: string;
  city?: string;
  address?: string;
  items?: string;
  image?: string;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function safeId(orderId: string) {
  return orderId.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 40);
}

function imageBytes(image: string) {
  const match = image.match(/^data:image\/(?:jpeg|jpg|png|webp);base64,([a-zA-Z0-9+/=]+)$/);
  if (!match) return null;
  const bytes = Buffer.from(match[1], "base64");
  if (bytes.length < 100 || bytes.length > 1_500_000) return null;
  return { base64: match[1], bytes };
}

export async function receivePaymentProof(body: PaymentProofBody) {
  const orderId = safeId(body.orderId ?? "");
  const image = imageBytes(body.image ?? "");
  if (!orderId || !image) return { ok: false as const, error: "The screenshot could not be read." };

  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(path.join(DIR, `${orderId}.jpg`), image.bytes);

  const from = process.env.OFFERS_FROM_EMAIL;
  const key = process.env.RESEND_API_KEY;
  if (!from || !key) return { ok: true as const, mailed: false };

  const method =
    body.method === "sadapay" ? "Sadapay" : body.method === "cod" ? "Cash on Delivery (advance)" : "JazzCash";
  const lines = [
    ["Order", orderId],
    ["Method", method],
    ["Amount", body.amount || ""],
    ["Name", body.name || ""],
    ["Email", body.email || ""],
    ["Phone", body.phone || ""],
    ["City", body.city || ""],
    ["Address", body.address || ""],
    ["Items", body.items || ""],
  ];
  const html = `<p>A customer sent a payment screenshot for confirmation.</p><ul>${lines
    .map(([label, value]) => `<li><strong>${label}:</strong> ${escapeHtml(value)}</li>`)
    .join("")}</ul>`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [OWNER],
      subject: `Payment screenshot for ${orderId}`,
      html,
      attachments: [{ filename: `${orderId}.jpg`, content: image.base64 }],
    }),
  });
  if (!response.ok) {
    return { ok: true as const, mailed: false, error: "The screenshot was saved, but the email did not send." };
  }
  return { ok: true as const, mailed: true };
}
