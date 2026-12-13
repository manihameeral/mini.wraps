import type { QuizAnswers } from "../src/types/ai.js";
import { askGemini } from "../server/askGemini.js";
import { retrieveForWrapWise } from "../server/rag.js";

function isQuizAnswers(value: unknown): value is QuizAnswers {
  if (!value || typeof value !== "object") return false;
  const answers = value as QuizAnswers;
  return Boolean(
    answers.recipient &&
      answers.gender &&
      answers.age &&
      answers.place &&
      answers.occasion &&
      answers.personality &&
      answers.interest &&
      answers.budget,
  );
}

export default async function handler(req: { method?: string; body?: unknown }, res: {
  status: (code: number) => { json: (body: unknown) => void };
}) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  if (!isQuizAnswers(req.body)) {
    res.status(400).json({ error: "Missing quiz answers" });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY ?? "";
  if (!apiKey) {
    res.status(503).json({ error: "Gemini is not configured" });
    return;
  }

  try {
    const passages = await retrieveForWrapWise(apiKey, req.body);
    const result = await askGemini(apiKey, req.body, passages);
    res.status(200).json(result);
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : "Gemini failed" });
  }
}
