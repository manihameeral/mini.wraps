import { buildRecommendationFromIdeas, getRecommendation, type GeminiGiftIdea } from "./getRecommendation";
import type { AIRecommendation, QuizAnswers } from "../../types/ai";

export async function fetchRecommendation(answers: QuizAnswers): Promise<AIRecommendation> {
  try {
    const response = await fetch("/api/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(answers),
    });
    if (!response.ok) throw new Error("Gemini unavailable");
    const data = (await response.json()) as {
      explanation?: string;
      ideas?: GeminiGiftIdea[];
    };
    const recommendation = buildRecommendationFromIdeas(answers, data.ideas ?? [], data.explanation);
    if (recommendation) return recommendation;
  } catch {
    // Use the local matcher if Gemini is down or returns nothing usable.
  }
  return getRecommendation(answers);
}
