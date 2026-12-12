import { retrieveGifts, type GiftPassage } from "../src/lib/ai/getRecommendation.ts";
import type { QuizAnswers } from "../src/types/ai.ts";

const EMBED_MODEL = "gemini-embedding-001";
const documentVectors = new Map<string, number[]>();

function cosine(left: number[], right: number[]) {
  let dot = 0;
  let leftNorm = 0;
  let rightNorm = 0;
  const length = Math.min(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    dot += left[index] * right[index];
    leftNorm += left[index] * left[index];
    rightNorm += right[index] * right[index];
  }
  if (leftNorm === 0 || rightNorm === 0) return 0;
  return dot / (Math.sqrt(leftNorm) * Math.sqrt(rightNorm));
}

async function embed(apiKey: string, texts: string[], task: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY") {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${EMBED_MODEL}:batchEmbedContents?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requests: texts.map((text) => ({
          model: `models/${EMBED_MODEL}`,
          content: { parts: [{ text: text.slice(0, 1500) }] },
          taskType: task,
          outputDimensionality: 768,
        })),
      }),
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!response.ok) return null;
  const data = (await response.json()) as { embeddings?: Array<{ values?: number[] }> };
  const rows = data.embeddings?.map((row) => row.values ?? []) ?? [];
  if (rows.length !== texts.length || rows.some((row) => row.length === 0)) return null;
  return rows;
}

async function rerank(apiKey: string, answers: QuizAnswers, passages: GiftPassage[]) {
  const missing = passages.filter((passage) => !documentVectors.has(passage.id));
  const query = `Gift for ${answers.recipient}, ${answers.gender}, age ${answers.age}, in ${answers.place}. Occasion ${answers.occasion}. Personality ${answers.personality}. Interest ${answers.interest}. Budget ${answers.budget}.`;
  const [queryVectors, documentBatch] = await Promise.all([
    embed(apiKey, [query], "RETRIEVAL_QUERY"),
    missing.length > 0 ? embed(apiKey, missing.map((passage) => passage.text), "RETRIEVAL_DOCUMENT") : Promise.resolve([]),
  ]);
  if (!queryVectors) return null;
  if (missing.length > 0) {
    if (!documentBatch) return null;
    missing.forEach((passage, index) => documentVectors.set(passage.id, documentBatch[index]));
  }
  const queryVector = queryVectors[0];
  return [...passages].sort((left, right) => {
    const leftScore = cosine(queryVector, documentVectors.get(left.id) ?? []);
    const rightScore = cosine(queryVector, documentVectors.get(right.id) ?? []);
    return rightScore - leftScore;
  });
}

export async function retrieveForWrapWise(apiKey: string, answers: QuizAnswers) {
  const lexical = retrieveGifts(answers, 16);
  if (lexical.length <= 3) return lexical;
  try {
    const ranked = await rerank(apiKey, answers, lexical);
    return (ranked ?? lexical).slice(0, 8);
  } catch {
    return lexical.slice(0, 8);
  }
}
