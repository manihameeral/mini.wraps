const TOKEN_KEY = "mini.wraps.token";

export type ShopResult = { ok: boolean; status: number; data: Record<string, unknown> };

export function authToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveAuthToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function shopFetch(
  action: string,
  body?: Record<string, unknown>,
  search?: Record<string, string>,
): Promise<ShopResult | null> {
  const headers: Record<string, string> = {};
  const token = authToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers["X-Mini-Token"] = token;
  }
  const method = body ? "POST" : "GET";
  if (body) headers["Content-Type"] = "application/json";
  const params = new URLSearchParams({ action });
  if (search) {
    for (const [key, value] of Object.entries(search)) params.set(key, value);
  }
  try {
    const response = await fetch(`/api/shop?${params.toString()}`, {
      method,
      headers,
      cache: "no-store",
      body: body ? JSON.stringify({ action, ...body }) : undefined,
    });
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: response.ok, status: response.status, data };
  } catch {
    return null;
  }
}
