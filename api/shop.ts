import { handleShop } from "../server/shop.js";

type HeaderValue = string | string[] | undefined;

function readHeader(headers: Record<string, HeaderValue> | undefined, name: string) {
  if (!headers) return "";
  const wanted = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() !== wanted) continue;
    const picked = Array.isArray(value) ? value[0] : value;
    return picked?.trim() ?? "";
  }
  return "";
}

export default async function handler(
  req: { method?: string; url?: string; body?: Record<string, unknown>; headers?: Record<string, HeaderValue> },
  res: { setHeader: (name: string, value: string) => void; status: (code: number) => { json: (body: unknown) => void } },
) {
  res.setHeader("Cache-Control", "private, no-store");
  try {
    const authorization = readHeader(req.headers, "authorization");
    const custom = readHeader(req.headers, "x-mini-token");
    const result = await handleShop({
      method: req.method,
      url: req.url,
      authorization: authorization || (custom ? `Bearer ${custom}` : undefined),
      body: req.body,
    });
    res.status(result.status).json(result.body);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : "The shop could not finish signing you in." });
  }
}
