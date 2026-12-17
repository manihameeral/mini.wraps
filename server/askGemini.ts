import { budgetCap, budgetFloor, why, type GiftPassage } from "../src/lib/ai/getRecommendation.js";
import type { QuizAnswers } from "../src/types/ai.js";

const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];

export type OutsideIdea = {
  giftName: string;
  description: string;
  estimatedPrice: string;
  contents: string[];
  reason?: string;
};

function extractJson(text: string): { explanation?: string; productIds?: unknown; ideas?: unknown; reasons?: unknown } {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : trimmed;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) return {};
  return JSON.parse(raw.slice(start, end + 1));
}

function priceAmount(value: string) {
  return parseInt(value.replace(/[^0-9]/g, ""), 10) || 0;
}

function formatRs(amount: number) {
  return `Rs ${amount.toLocaleString("en-PK")}`;
}

const RETAILERS: Array<{ test: RegExp; name: string; search: (query: string) => string }> = [
  { test: /daraz/i, name: "Daraz", search: (query) => `https://www.daraz.pk/catalog/?q=${encodeURIComponent(query)}` },
  { test: /sapphire/i, name: "Sapphire", search: (query) => `https://pk.sapphireonline.pk/search?q=${encodeURIComponent(query)}` },
  { test: /khaadi/i, name: "Khaadi", search: (query) => `https://www.khaadi.com/search?q=${encodeURIComponent(query)}` },
  { test: /limelight/i, name: "Limelight", search: (query) => `https://www.limelight.pk/search?q=${encodeURIComponent(query)}` },
  { test: /junaid|^j\.?$/i, name: "J.", search: (query) => `https://www.junaidjamshed.com/catalogsearch/result/?q=${encodeURIComponent(query)}` },
  { test: /bonanza/i, name: "Bonanza Satrangi", search: (query) => `https://bonanzasatrangi.com/search?q=${encodeURIComponent(query)}` },
  { test: /gul ahmed/i, name: "Gul Ahmed", search: (query) => `https://www.gulahmedshop.com/catalogsearch/result/?q=${encodeURIComponent(query)}` },
  { test: /outfitters/i, name: "Outfitters", search: (query) => `https://outfitters.com.pk/search?q=${encodeURIComponent(query)}` },
  { test: /naheed/i, name: "Naheed", search: (query) => `https://www.naheed.pk/catalogsearch/result/?q=${encodeURIComponent(query)}` },
  { test: /alkaram/i, name: "Alkaram", search: (query) => `https://www.alkaramstudio.com/search?q=${encodeURIComponent(query)}` },
  { test: /breakout/i, name: "Breakout", search: (query) => `https://breakout.com.pk/search?q=${encodeURIComponent(query)}` },
  { test: /engine/i, name: "Engine", search: (query) => `https://engine.com.pk/search?q=${encodeURIComponent(query)}` },
  { test: /miniso/i, name: "Miniso", search: (query) => `https://www.daraz.pk/catalog/?q=${encodeURIComponent(`Miniso ${query}`)}` },
];

function outsideItemCount(budget: number) {
  if (budget <= 1600) return 3;
  if (budget <= 2000) return 4;
  if (budget <= 3000) return 5;
  if (budget <= 5000) return 6;
  return 8;
}

function retailerFor(site: string) {
  return RETAILERS.find((shop) => shop.test.test(site.trim())) ?? RETAILERS[0];
}

function sourceLine(name: string, price: number, site: string) {
  const shop = retailerFor(site);
  return `${name} · ${formatRs(price)} · ${shop.name} · ${shop.search(name)}`;
}

function readRawItems(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (typeof item === "string") {
      const name = item.replace(/\s+/g, " ").trim();
      return name ? [{ name, price: 0, site: "Daraz" }] : [];
    }
    if (!item || typeof item !== "object") return [];
    const record = item as { name?: unknown; price?: unknown; site?: unknown };
    const name = typeof record.name === "string" ? record.name.replace(/\s+/g, " ").trim() : "";
    if (!name) return [];
    const price = typeof record.price === "number" ? record.price : priceAmount(String(record.price ?? ""));
    const site = typeof record.site === "string" ? record.site : "Daraz";
    return [{ name, price, site }];
  });
}
function alignPrices(ideas: OutsideIdea[], shopPrices: number[], budget: number, floor: number): OutsideIdea[] {
  const anchors = shopPrices.filter((price) => price >= floor).slice(0, 2);
  const ceiling = Math.min(budget, anchors.length ? Math.max(...anchors) : budget);
  return ideas.map((idea, index) => {
    const anchor = anchors[index] ?? anchors[anchors.length - 1] ?? ceiling;
    const target = Math.min(Math.max(anchor, floor), ceiling);
    const current = priceAmount(idea.estimatedPrice);
    const nearShopPrice = current >= floor && current <= ceiling && Math.abs(current - target) <= Math.max(300, Math.round(target * 0.15));
    const giftPrice = nearShopPrice ? current : target;
    const contents = idea.contents.map((line) => line.split(" · ")[0]);
    return { ...idea, estimatedPrice: formatRs(giftPrice), contents };
  });
}

function cleanIdeas(value: unknown, shopNames: string[], itemCount: number): OutsideIdea[] {
  if (!Array.isArray(value)) return [];
  const blocked = shopNames.map((name) => name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim());
  const ideas: OutsideIdea[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const record = item as { giftName?: unknown; description?: unknown; estimatedPrice?: unknown; items?: unknown; contents?: unknown; reason?: unknown };
    const giftName = typeof record.giftName === "string" ? record.giftName.replace(/\s+/g, " ").trim() : "";
    const description = typeof record.description === "string" ? record.description.replace(/\s+/g, " ").trim() : "";
    const estimatedPrice = typeof record.estimatedPrice === "string" ? record.estimatedPrice.replace(/\s+/g, " ").trim() : "";
    const reason = cleanReason(record.reason);
    const rawItems = readRawItems(record.items ?? record.contents).slice(0, itemCount);
    const contents = rawItems.map((entry) => sourceLine(entry.name, entry.price, entry.site));
    const folded = giftName.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const copiesShop = blocked.some(
      (name) => folded === name || (folded.length >= 8 && name.length >= 8 && (folded.includes(name) || name.includes(folded))),
    );
    const amount = priceAmount(estimatedPrice);
    if (giftName.length < 3 || description.length < 8 || amount <= 0 || contents.length < 2 || copiesShop) continue;
    ideas.push({ giftName, description, estimatedPrice, contents, reason });
  }
  return ideas;
}

function cleanReason(value: unknown) {
  if (typeof value !== "string") return undefined;
  const text = value.replace(/\s+/g, " ").replace(/[—–]/g, ", ").trim();
  if (text.length < 40 || text.length > 420 || /https?:\/\//i.test(text)) return undefined;
  return text;
}

function readReasons(value: unknown, allowed: Set<string>) {
  const reasons = new Map<string, string>();
  if (!Array.isArray(value)) return reasons;
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const record = item as { id?: unknown; text?: unknown };
    const id = typeof record.id === "string" ? record.id : "";
    const text = cleanReason(record.text);
    if (!allowed.has(id) || !text || reasons.has(id)) continue;
    reasons.set(id, text);
  }
  return reasons;
}

export async function askGemini(apiKey: string, answers: QuizAnswers, passages: GiftPassage[]) {
  const allowed = new Set(passages.map((passage) => passage.id));
  const itemCount = outsideItemCount(budgetCap(answers.budget));
  const shops = "Daraz, Sapphire, Khaadi, Limelight, J., Bonanza Satrangi, Gul Ahmed, Outfitters, Naheed, Alkaram, Breakout, Engine, Miniso";
  const prompt = `You are WrapWise, the gift assistant for mini.wraps, a Pakistani boutique that wraps and delivers gifts.

Use retrieval-augmented generation for the shop gifts only. The two shop gifts must come from the retrieved list. The two invented gifts must not. Do not use em dashes.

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

Choose exactly 2 shop gifts from the retrieved list, best first. Their ids must be copied from that list.

Then invent exactly 2 more gifts that are not sold by mini.wraps. Base them on the quiz. Do not copy a retrieved gift name or its contents. Do not use a mini.wraps product name.

Price each invented gift to match one chosen shop gift, and never below Rs ${budgetFloor(answers.budget)} when that minimum is above 0. The first invented gift costs about the same as the first shop gift, and the second about the same as the second. Never go above Rs ${budgetCap(answers.budget)} or above the more expensive shop gift. For a Rs 5000+ budget, every gift must cost at least Rs 5000.

Each invented gift needs exactly ${itemCount} real items a buyer can find today on a Pakistani shop website. Use only these shops: ${shops}. Pick items whose prices fit that gift. The item prices must be positive integers in rupees and must add up to the gift price. A higher budget means more items, so do not stop at 3 when ${itemCount} is higher. Do not invent luxury goods that cost more than the gift.

Return JSON only:
{"productIds":["id","id"],"reasons":[{"id":"id","text":"Why this shop gift matches the recipient, occasion, personality, interest, place, and budget."},{"id":"id","text":"A different reason for the second shop gift."}],"ideas":[{"giftName":"...","description":"...","estimatedPrice":"Rs 1500","reason":"Why this invented gift matches the same requirements.","items":[{"name":"Silk scarf","site":"Daraz","price":800},{"name":"Pearl hairpin","site":"Limelight","price":700}]}]}

Each reason names that gift and says why it fits this customer. Use the recipient, occasion, personality, interest, place, and budget. Give every gift its own reason. Do not mention retrieval, ids, or that a gift is from a list.`;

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
    const floor = budgetFloor(answers.budget);
    const cap = budgetCap(answers.budget);
    const chosenIds = [...new Set(productIds)]
      .filter((id) => {
        const price = passages.find((passage) => passage.id === id)?.price ?? 0;
        return price >= floor && price <= cap;
      })
      .slice(0, 2);
    const shopPrices = chosenIds.map((id) => passages.find((passage) => passage.id === id)?.price ?? 0);
    const ideas = alignPrices(
      cleanIdeas(parsed.ideas, passages.map((passage) => passage.name), itemCount),
      shopPrices,
      budgetCap(answers.budget),
      budgetFloor(answers.budget),
    );
    const reasons = readReasons(parsed.reasons, allowed);
    const quizWords = [answers.recipient, answers.occasion, answers.personality, answers.interest, answers.place, answers.age, answers.gender, answers.budget]
      .join(" ")
      .toLowerCase()
      .split(/[^a-z0-9+]+/)
      .filter((word) => word.length > 2);
    const fitsQuiz = (text: string) => quizWords.some((word) => text.toLowerCase().includes(word));
    for (const [id, text] of reasons) {
      if (!fitsQuiz(text)) reasons.delete(id);
    }
    const keptIdeas = ideas.slice(0, 2).map((idea) => (idea.reason && fitsQuiz(idea.reason) ? idea : { ...idea, reason: undefined }));
    const reasonList = chosenIds.map((id) => reasons.get(id)).filter((text): text is string => Boolean(text));
    if (chosenIds.length > 0) {
      return {
        explanation: reasonList.join(" ") || why(answers),
        reasons: chosenIds.flatMap((id) => {
          const text = reasons.get(id);
          return text ? [{ id, text }] : [];
        }),
        productIds: chosenIds,
        ideas: keptIdeas,
      };
    }
    lastError = "Gemini did not choose retrieved gifts";
  }
  throw new Error(lastError);
}
