import type { Plugin } from "vite";
import type { QuizAnswers } from "../src/types/ai.js";
import { askGemini } from "./askGemini.js";
import { retrieveForWrapWise } from "./rag.js";

function readJsonBody(req: NodeJS.ReadableStream): Promise<QuizAnswers> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}") as QuizAnswers);
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

export function recommendPlugin(apiKey: string): Plugin {
  const handler = async (req: any, res: any, next: any) => {
    if (req.url?.split("?")[0] !== "/api/recommend") return next();
    if (req.method !== "POST") {
      res.statusCode = 405;
      res.end("Method not allowed");
      return;
    }
    try {
      const answers = await readJsonBody(req);
      if (!answers?.recipient || !answers.gender || !answers.age || !answers.place || !answers.occasion || !answers.personality || !answers.interest || !answers.budget) {
        res.statusCode = 400;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "Missing quiz answers" }));
        return;
      }
      if (!apiKey) {
        res.statusCode = 503;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "Gemini is not configured" }));
        return;
      }
      const passages = await retrieveForWrapWise(apiKey, answers);
      const result = await askGemini(apiKey, answers, passages);
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(result));
    } catch (error) {
      res.statusCode = 502;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: error instanceof Error ? error.message : "Gemini failed" }));
    }
  };

  return {
    name: "gemini-recommend",
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}
