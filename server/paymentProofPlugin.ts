import type { Plugin } from "vite";
import { receivePaymentProof, type PaymentProofBody } from "./paymentProof.js";

function readBody(req: NodeJS.ReadableStream): Promise<PaymentProofBody> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}") as PaymentProofBody);
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

export function paymentProofPlugin(): Plugin {
  return {
    name: "payment-proof",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split("?")[0] !== "/api/payment-proof") return next();
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "Method not allowed" }));
          return;
        }
        try {
          const result = await receivePaymentProof(await readBody(req));
          res.statusCode = result.ok ? 200 : 400;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(result));
        } catch (error) {
          res.statusCode = 502;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: error instanceof Error ? error.message : "Could not send the screenshot" }));
        }
      });
    },
  };
}
