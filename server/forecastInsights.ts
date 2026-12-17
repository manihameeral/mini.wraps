const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash"];

function numbersIn(text: string) {
  return text.match(/\d[\d,]*/g) ?? [];
}

function grounded(lines: string[], facts: string) {
  return lines.every((line) => numbersIn(line).every((value) => facts.includes(value) || facts.includes(value.replace(/,/g, ""))));
}

export async function writeForecastInsights(apiKey: string, facts: unknown): Promise<string[] | null> {
  if (!apiKey) return null;
  const packed = JSON.stringify(facts);
  const prompt = `You write three sentences for an inventory briefing at mini.wraps, a gift shop in Pakistan.

Use only the figures in this JSON. Do not invent percentages, dates, or products. Name the leading item and its share of units sold, state whether projected demand exceeds stock, and state whether the series is long enough for a seasonal model. Formal and precise. Do not copy the reason field word for word. No em dashes. No marketing language.

${packed}

Return JSON only: {"insights":["...","...","..."]}`;

  for (const model of MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(12_000),
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
          }),
        },
      );
      if (!response.ok) continue;
      const data = (await response.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
      const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start === -1 || end === -1) continue;
      const parsed = JSON.parse(text.slice(start, end + 1)) as { insights?: unknown };
      const lines = Array.isArray(parsed.insights) ? parsed.insights.filter((line): line is string => typeof line === "string" && line.trim().length > 0) : [];
      if (lines.length >= 3 && grounded(lines.slice(0, 3), packed)) return lines.slice(0, 3).map((line) => line.trim());
    } catch {
      continue;
    }
  }
  return null;
}
