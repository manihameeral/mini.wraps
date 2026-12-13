import { addSubscriber } from "../server/offerMail.ts";

export default function handler(
  req: { method?: string; body?: { email?: string } },
  res: { status: (code: number) => { json: (body: unknown) => void } },
) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  const result = addSubscriber(req.body?.email ?? "");
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.status(200).json({ ok: true });
}
