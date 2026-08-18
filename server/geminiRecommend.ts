import type { Plugin } from "vite";
import type { QuizAnswers } from "../src/types/ai";

const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];

const BUDGET_CAP: Record<string, number> = {
  "Rs 1000": 1600,
  "Rs 2000": 2000,
  "Rs 3000": 3000,
  "Rs 5000+": 5500,
};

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

function extractJson(text: string): {
  explanation?: string;
  ideas?: Array<{ giftName?: string; description?: string; contents?: string[]; price?: number }>;
} {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : trimmed;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) return {};
  return JSON.parse(raw.slice(start, end + 1));
}

async function askGemini(apiKey: string, answers: QuizAnswers) {
  const cap = BUDGET_CAP[answers.budget] ?? 2000;
  const prompt = `You are WrapWise, the gift assistant for mini.wraps, a Pakistani boutique that wraps and delivers gifts.

A customer answered this quiz:
- Recipient: ${answers.recipient}
- Gender: ${answers.gender}
- Occasion: ${answers.occasion}
- Personality: ${answers.personality}
- Budget: ${answers.budget} (stay at or under Rs ${cap})

Invent 3 original gift ideas yourself. Do not limit yourself to a fixed shop catalog. Suggest thoughtful, practical gifts someone in Pakistan could actually give, such as snacks, perfume, clothes, jewellery, books, mugs, plants, hampers, keepsakes, and similar. mini.wraps can assemble and wrap the idea as a custom hamper. Do not use em dashes.

Gender rules are strict:
- If gender is Male, do not recommend jewellery, jhumkas, bangles, hijabs, scrunchies, nail kits, or other women-only gifts.
- If gender is Female, do not recommend men's clothing, wallets, or men's perfume unless it clearly fits.

Each idea needs a short name, 3-6 specific items inside, and a realistic price in Pakistani rupees.

Return JSON only:
{"explanation":"2-4 short, plain sentences about why these ideas fit. No luxury marketing language.","ideas":[{"giftName":"...","description":"one short line","contents":["item 1","item 2","item 3"],"price":1800},{"giftName":"...","description":"...","contents":["..."],"price":1500},{"giftName":"...","description":"...","contents":["..."],"price":2000}]}

Best idea first, then 2 alternatives. Prices must be numbers, not strings.`;

  let lastError = "Gemini request failed";
  for (const model of MODELS) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            responseMimeType: "application/json",
          },
        }),
      },
    );
    const data = (await response.json()) as {
      error?: { message?: string };
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    if (!response.ok) {
      lastError = data.error?.message ?? `${model} returned ${response.status}`;
      continue;
    }
    const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
    const parsed = extractJson(text);
    if (Array.isArray(parsed.ideas) && parsed.ideas.length > 0) {
      return {
        explanation: typeof parsed.explanation === "string" ? parsed.explanation : "",
        ideas: parsed.ideas,
      };
    }
    lastError = "Gemini did not return gift ideas";
  }
  throw new Error(lastError);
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
      if (!answers?.recipient || !answers.gender || !answers.occasion || !answers.personality || !answers.budget) {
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
      const result = await askGemini(apiKey, answers);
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
