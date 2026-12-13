import { handleShop } from "../server/shop.js";

type HeaderValue = string | string[] | undefined;

export default async function handler(
  req: { method?: string; url?: string; body?: Record<string, unknown>; headers?: { authorization?: HeaderValue } },
  res: { status: (code: number) => { json: (body: unknown) => void } },
) {
  const authorization = req.headers?.authorization;
  const result = await handleShop({
    method: req.method,
    url: req.url,
    authorization: Array.isArray(authorization) ? authorization[0] : authorization,
    body: req.body,
  });
  res.status(result.status).json(result.body);
}
