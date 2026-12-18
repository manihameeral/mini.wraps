import type { Plugin } from "vite";
import { handleShop } from "./shop.js";

function readBody(req: NodeJS.ReadableStream): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    req.on("end", () => {
      try {
        const text = Buffer.concat(chunks).toString("utf8");
        resolve(text ? (JSON.parse(text) as Record<string, unknown>) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

export function shopPlugin(): Plugin {
  return {
    name: "shop-database",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split("?")[0];
        if (path !== "/api/shop") return next();
        try {
          const body = req.method === "POST" ? await readBody(req) : undefined;
          const extra = req.headers["x-mini-token"];
          const custom = Array.isArray(extra) ? extra[0] : extra;
          const result = await handleShop({
            method: req.method,
            url: req.url,
            authorization: req.headers.authorization || (custom ? `Bearer ${custom}` : undefined),
            body,
          });
          res.statusCode = result.status;
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Cache-Control", "private, no-store");
          res.end(JSON.stringify(result.body));
        } catch (error) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: error instanceof Error ? error.message : "The shop could not be reached." }));
        }
      });
    },
  };
}
