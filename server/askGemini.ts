import { why, type GiftPassage } from "../src/lib/ai/getRecommendation.ts";
import type { QuizAnswers } from "../src/types/ai.js";

const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];

function extractJson(text: string): { explanation?: string; productIds?: unknown } {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : trimmed;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) return {};
  return JSON.parse(raw.slice(start, end + 1));
}

export async function askGemini(apiKey: string, answers: QuizAnswers, passages: GiftPassage[]) {
  const allowed = new Set(passages.map((passage) => passage.id));
  const prompt = `You are WrapWise, the gift assistant for mini.wraps, a Pakistani boutique that wraps and delivers gifts.

Use retrieval-augmented generation. The gifts below were retrieved from the shop for this quiz. Recommend only from this list. Do not invent a gift, a price, or contents that are not in the list. Do not use em dashes.

Quiz:
- Recipient: ${answers.recipient}
- Gender: ${answers.gender}
- Age: ${answers.age}
- Region and location: ${answers.place}
- Occasion: ${answers.occasion}
- Personality: ${answers.personality}
- Interest: ${answers.interest}
- Budget: ${answers.budget}

Retrieved gifts:
${passages.map((passage, index) => `${index + 1}. ${passage.text}`).join("\n")}

Choose the 3 best ids for this person, best first. Do not describe the gifts.

Return JSON only:
{"productIds":["id","id","id"]}`;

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
            temperature: 0.2,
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
    const productIds = Array.isArray(parsed.productIds)
      ? parsed.productIds.filter((id): id is string => typeof id === "string" && allowed.has(id))
      : [];
    if (productIds.length > 0) {
      return {
        explanation: why(answers),
        productIds: [...new Set(productIds)].slice(0, 3),
      };
    }
    lastError = "Gemini did not choose retrieved gifts";
  }
  throw new Error(lastError);
}
