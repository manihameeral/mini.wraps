import { buildRecommendationFromIds, getRecommendation } from "./getRecommendation";
import type { AIRecommendation, QuizAnswers } from "../../types/ai";

export async function fetchRecommendation(answers: QuizAnswers): Promise<AIRecommendation> {
  try {
    const response = await fetch("/api/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(answers),
    });
    if (!response.ok) throw new Error("Gemini unavailable");
    const data = (await response.json()) as { explanation?: string; productIds?: unknown };
    const productIds = Array.isArray(data.productIds) ? data.productIds.filter((id): id is string => typeof id === "string") : [];
    const recommendation = buildRecommendationFromIds(answers, productIds, data.explanation);
    if (recommendation) return recommendation;
  } catch {
    // The local retriever still uses the same shop gifts when generation is unavailable.
  }
  return getRecommendation(answers);
}
