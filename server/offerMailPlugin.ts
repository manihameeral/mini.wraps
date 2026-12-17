import type { Plugin } from "vite";
import { signedInEmails } from "./db.js";
import { addSubscriber, announceNewOffers } from "./offerMail.js";

function readJsonBody(req: NodeJS.ReadableStream): Promise<{ email?: string }> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}") as { email?: string });
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function send(res: { statusCode: number; setHeader: (name: string, value: string) => void; end: (body: string) => void }, code: number, body: unknown) {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

export function offerMailPlugin(): Plugin {
  return {
    name: "offer-mail",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split("?")[0];
        if (url !== "/api/subscribe" && url !== "/api/offers/check") return next();
        if (req.method !== "POST") {
          send(res, 405, { error: "Method not allowed" });
          return;
        }
        try {
          if (url === "/api/subscribe") {
            const body = await readJsonBody(req);
            const result = addSubscriber(body.email ?? "");
            send(res, result.ok ? 200 : 400, result.ok ? { ok: true } : { error: result.error });
            return;
          }
          send(res, 200, await announceNewOffers(signedInEmails()));
        } catch (error) {
          send(res, 502, { error: error instanceof Error ? error.message : "Could not send offer email" });
        }
      });
    },
  };
}
