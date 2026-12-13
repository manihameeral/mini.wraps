import { receivePaymentProof, type PaymentProofBody } from "../server/paymentProof.js";

export default async function handler(
  req: { method?: string; body?: PaymentProofBody },
  res: { status: (code: number) => { json: (body: unknown) => void } },
) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  try {
    const result = await receivePaymentProof(req.body ?? {});
    res.status(result.ok ? 200 : 400).json(result);
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : "Could not send the screenshot" });
  }
}
