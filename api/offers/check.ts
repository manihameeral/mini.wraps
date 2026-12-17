import { signedInEmails } from "../../server/db.js";
import { announceNewOffers } from "../../server/offerMail.js";

export default async function handler(
  req: { method?: string },
  res: { status: (code: number) => { json: (body: unknown) => void } },
) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  try {
    res.status(200).json(await announceNewOffers(signedInEmails()));
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : "Could not send offer email" });
  }
}
