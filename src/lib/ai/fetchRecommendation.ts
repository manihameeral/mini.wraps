import { buildRecommendationFromIds, getRecommendation } from "./getRecommendation";
import type { AIRecommendation, QuizAnswers, SuggestedGift } from "../../types/ai";

function readIdeas(value: unknown): SuggestedGift[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as { giftName?: unknown; description?: unknown; estimatedPrice?: unknown; contents?: unknown; reason?: unknown };
    if (typeof record.giftName !== "string" || typeof record.description !== "string" || typeof record.estimatedPrice !== "string") return [];
    const contents = Array.isArray(record.contents) ? record.contents.filter((line): line is string => typeof line === "string") : [];
    const reason = typeof record.reason === "string" ? record.reason.trim() : undefined;
    return [{ giftName: record.giftName, description: record.description, estimatedPrice: record.estimatedPrice, imageUrl: "", contents, reason }];
  });
}

function readReasons(value: unknown) {
  const reasons = new Map<string, string>();
  if (!Array.isArray(value)) return reasons;
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const record = item as { id?: unknown; text?: unknown };
    if (typeof record.id !== "string" || typeof record.text !== "string" || !record.text.trim()) continue;
    reasons.set(record.id, record.text.trim());
  }
  return reasons;
}

export async function fetchRecommendation(answers: QuizAnswers): Promise<AIRecommendation> {
  try {
    const response = await fetch("/api/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(answers),
    });
    if (!response.ok) throw new Error("Gemini unavailable");
    const data = (await response.json()) as { explanation?: string; productIds?: unknown; ideas?: unknown; reasons?: unknown };
    const productIds = Array.isArray(data.productIds) ? data.productIds.filter((id): id is string => typeof id === "string") : [];
    const recommendation = buildRecommendationFromIds(answers, productIds, data.explanation, readIdeas(data.ideas), readReasons(data.reasons));
    if (recommendation) return recommendation;
  } catch {
    // The local retriever still uses the same shop gifts when generation is unavailable.
  }
  return getRecommendation(answers);
}
