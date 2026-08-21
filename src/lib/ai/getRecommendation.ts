import { PRODUCTS, type Product } from "../../data/products";
import type {
  AIRecommendation,
  Budget,
  Gender,
  Occasion,
  Personality,
  QuizAnswers,
  Recipient,
  SuggestedGift,
} from "../../types/ai";

const BUDGET_MAX: Record<Budget, number> = {
  "Rs 1000": 1600,
  "Rs 2000": 2000,
  "Rs 3000": 3000,
  "Rs 5000+": 10000,
};

const SKIP_IDS = new Set(["p11", "p12"]);

const GIFT_GENDER: Record<string, Gender[]> = {
  p1: ["Male", "Female"],
  p2: ["Female"],
  p3: ["Female"],
  p1b: ["Female"],
  p1c: ["Male", "Female"],
  p1d: ["Female"],
  p1e: ["Female"],
  p1f: ["Male", "Female"],
  p1g: ["Female"],
  p1h: ["Female"],
  p1i: ["Female"],
  p1j: ["Female"],
  p1k: ["Female"],
  p4: ["Male", "Female"],
  p5: ["Male", "Female"],
  p6: ["Male"],
  p4b: ["Female"],
  p4c: ["Female"],
  p4d: ["Male"],
  p7: ["Female"],
  p8: ["Male", "Female"],
  p9: ["Male", "Female"],
  p10: ["Male", "Female"],
  p10b: ["Female"],
  p10c: ["Female"],
  p10d: ["Female"],
  p12b: ["Male", "Female"],
  p12c: ["Male", "Female"],
  p12d: ["Male", "Female"],
  p12e: ["Male", "Female"],
  p12f: ["Male"],
  p12g: ["Male", "Female"],
  p12h: ["Female"],
  p12i: ["Male", "Female"],
  p12j: ["Female"],
  p12k: ["Male", "Female"],
  p13: ["Male"],
  p14: ["Female"],
  p14b: ["Female"],
  p14c: ["Female"],
  p14d: ["Female"],
  p14e: ["Female"],
  p14f: ["Female"],
  p14g: ["Female"],
  p14h: ["Female"],
  p15: ["Female"],
  p16: ["Male", "Female"],
  p16b: ["Male", "Female"],
  p16c: ["Female"],
  p16d: ["Female"],
  p16e: ["Female"],
  p16f: ["Male", "Female"],
};

function fitsGender(productId: string, gender: Gender) {
  return (GIFT_GENDER[productId] ?? ["Male", "Female"]).includes(gender);
}

interface GiftMatch {
  occasions: Occasion[];
  recipients: Recipient[];
  personalities: Personality[];
  contents: string[];
}

const GIFT_MATCH: Record<string, GiftMatch> = {
  p1: {
    occasions: ["Anniversary", "Birthday", "Just Because"],
    recipients: ["Partner", "Mom", "Friend"],
    personalities: ["Romantic", "Emotional"],
    contents: ["Framed photo collage", "Dairy Milk", "Opus chocolates", "Personal notes"],
  },
  p2: {
    occasions: ["Birthday", "Just Because", "Sorry"],
    recipients: ["Friend", "Sibling"],
    personalities: ["Funny"],
    contents: ["Candyland snacks", "Scrunchie", "Unicorn pen", "Hair clip"],
  },
  p3: {
    occasions: ["Birthday", "Just Because", "Congratulations"],
    recipients: ["Mom", "Friend", "Teacher"],
    personalities: ["Elegant", "Minimal", "Emotional"],
    contents: ["Press-on nails", "Body mist", "Beauty pouch"],
  },
  p1b: {
    occasions: ["Birthday", "Eid", "Congratulations"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Funny"],
    contents: ["Hijabs", "Flower hair clips", "Personalised card"],
  },
  p1c: {
    occasions: ["Anniversary", "Congratulations", "Just Because"],
    recipients: ["Partner", "Friend", "Sibling"],
    personalities: ["Romantic", "Emotional"],
    contents: ["Wrapped gifts", "Dairy Milk", "Anniversary banner", "Personal notes"],
  },
  p1d: {
    occasions: ["Birthday", "Eid", "Just Because"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Emotional"],
    contents: ["Beaded bracelets", "Hair claws", "Quran Verse Jar", "Macrame keychain"],
  },
  p1e: {
    occasions: ["Birthday", "Eid", "Just Because"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Elegant", "Emotional"],
    contents: ["Hijab", "Choco Bliss", "Tasbih counter", "Notebook", "Sheet mask"],
  },
  p1f: {
    occasions: ["Birthday", "Just Because"],
    recipients: ["Friend", "Partner", "Sibling"],
    personalities: ["Funny", "Romantic"],
    contents: ["Purple ribbon box", "Happy to see you sticker"],
  },
  p1g: {
    occasions: ["Birthday", "Just Because", "Anniversary"],
    recipients: ["Friend", "Sibling", "Partner"],
    personalities: ["Romantic", "Funny"],
    contents: ["Heart wrap", "Pink bracelet", "Sonnet chocolate"],
  },
  p1h: {
    occasions: ["Birthday", "Eid", "Just Because"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Elegant", "Emotional"],
    contents: ["Quran Verse Jar", "Name bracelet", "Polaroid photos"],
  },
  p1i: {
    occasions: ["Birthday", "Eid", "Just Because"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Elegant", "Emotional"],
    contents: ["Navy hijab", "Quran Verse Jar", "Mood tags"],
  },
  p1j: {
    occasions: ["Birthday", "Eid", "Congratulations"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Elegant"],
    contents: ["Sage hijab", "Terracotta hijab", "Hijab pins"],
  },
  p1k: {
    occasions: ["Birthday", "Just Because"],
    recipients: ["Friend", "Sibling"],
    personalities: ["Funny", "Emotional"],
    contents: ["Orange mug", "Name bracelet", "Flower hair clips", "Birthday card"],
  },
  p4: {
    occasions: ["Just Because", "Congratulations", "Eid"],
    recipients: ["Mom", "Teacher", "Friend"],
    personalities: ["Elegant", "Minimal"],
    contents: ["Lay's chips", "Como biscuits", "Quran Verse Jar"],
  },
  p5: {
    occasions: ["Birthday", "Just Because"],
    recipients: ["Partner", "Friend", "Sibling", "Mom"],
    personalities: ["Emotional", "Funny"],
    contents: ["Bow tumbler", "Choco Pie", "Personal notes"],
  },
  p6: {
    occasions: ["Congratulations", "Birthday", "Just Because"],
    recipients: ["Teacher", "Friend", "Partner"],
    personalities: ["Elegant", "Funny"],
    contents: ["Zellbury t-shirt", "Wallet", "Forever perfume", "Quran Verse Jar"],
  },
  p4b: {
    occasions: ["Eid", "Birthday", "Anniversary"],
    recipients: ["Mom", "Partner", "Friend", "Sibling"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Bangles", "Jewellery", "Beauty treats"],
  },
  p4c: {
    occasions: ["Birthday", "Eid", "Just Because"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Funny", "Elegant"],
    contents: ["Earbuds", "Scarf", "Candyland Puffs", "LU Milco"],
  },
  p4d: {
    occasions: ["Birthday", "Just Because", "Anniversary"],
    recipients: ["Partner", "Friend", "Sibling"],
    personalities: ["Elegant", "Funny", "Romantic"],
    contents: ["Activity Sky perfume", "Dairy Milk", "Birthday gift box"],
  },
  p7: {
    occasions: ["Anniversary", "Birthday", "Just Because"],
    recipients: ["Partner", "Friend"],
    personalities: ["Romantic", "Emotional"],
    contents: ["Butterfly bouquet", "Fairy lights"],
  },
  p8: {
    occasions: ["Birthday", "Just Because", "Anniversary"],
    recipients: ["Mom", "Partner", "Friend"],
    personalities: ["Elegant", "Minimal", "Emotional"],
    contents: ["Crochet tulips", "Crochet sunflower", "Quran Verse Jar"],
  },
  p9: {
    occasions: ["Birthday", "Just Because", "Anniversary"],
    recipients: ["Friend", "Partner", "Sibling"],
    personalities: ["Funny", "Romantic"],
    contents: ["Dairy Milk", "Snickers", "Chocolate bouquet"],
  },
  p10: {
    occasions: ["Birthday", "Just Because", "Sorry"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Funny"],
    contents: ["Crochet sunflowers", "Long-lasting bouquet"],
  },
  p10b: {
    occasions: ["Birthday", "Eid", "Just Because"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Funny"],
    contents: ["Jhumka earrings", "Bittens chocolate", "Hair claw", "Gift boxes"],
  },
  p10c: {
    occasions: ["Eid"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Jhumka earrings", "Bittens chocolate", "Happy Eid card"],
  },
  p10d: {
    occasions: ["Birthday", "Just Because", "Anniversary"],
    recipients: ["Friend", "Sibling", "Partner"],
    personalities: ["Emotional", "Romantic"],
    contents: ["Polaroid bouquet", "Purple satin bow", "Memory photos"],
  },
  p12b: {
    occasions: ["Anniversary", "Just Because"],
    recipients: ["Partner"],
    personalities: ["Romantic", "Emotional"],
    contents: ["5 Year photo frame", "Cadbury cookies", "Memory scrolls"],
  },
  p12c: {
    occasions: ["Congratulations", "Anniversary"],
    recipients: ["Partner", "Friend"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Framed Nikahnama", "Couple names and date"],
  },
  p12d: {
    occasions: ["Congratulations", "Anniversary"],
    recipients: ["Friend", "Partner"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Favour cones", "Personalised chocolate cards"],
  },
  p12e: {
    occasions: ["Anniversary", "Just Because", "Birthday"],
    recipients: ["Partner", "Friend"],
    personalities: ["Romantic", "Emotional"],
    contents: ["Song lyric cards", "Photo letter", "Dairy Milk", "Love notes"],
  },
  p12f: {
    occasions: ["Birthday", "Anniversary", "Just Because"],
    recipients: ["Partner", "Friend", "Sibling"],
    personalities: ["Funny", "Romantic"],
    contents: ["Denim jeans", "My man envelope", "Memory scroll"],
  },
  p12g: {
    occasions: ["Anniversary", "Just Because", "Birthday"],
    recipients: ["Partner", "Friend"],
    personalities: ["Romantic", "Funny"],
    contents: ["Sticker gift bag", "SoulMates sticker", "Love notes"],
  },
  p12h: {
    occasions: ["Birthday", "Just Because", "Congratulations"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Emotional", "Funny"],
    contents: ["Framed photo collage", "Friendship keepsake"],
  },
  p12i: {
    occasions: ["Congratulations", "Birthday"],
    recipients: ["Friend", "Teacher", "Sibling"],
    personalities: ["Elegant", "Emotional"],
    contents: ["Framed certificate", "White satin ribbon"],
  },
  p12j: {
    occasions: ["Birthday", "Eid", "Just Because"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Butterfly necklace", "Name bead bracelets"],
  },
  p12k: {
    occasions: ["Anniversary", "Just Because", "Birthday", "Sorry"],
    recipients: ["Partner", "Friend", "Sibling"],
    personalities: ["Emotional", "Romantic"],
    contents: ["Read Me When jar", "Mood notes", "mini.wraps card"],
  },
  p13: {
    occasions: ["Eid"],
    recipients: ["Mom", "Partner", "Friend"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Janan Gold perfume", "Happy Eid card", "Personalised note"],
  },
  p14: {
    occasions: ["Eid"],
    recipients: ["Mom", "Partner", "Sibling", "Friend"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Jhumka earrings", "Purple bangles", "Mehndi cone", "Bittens chocolate"],
  },
  p14b: {
    occasions: ["Eid"],
    recipients: ["Mom", "Partner", "Friend", "Sibling", "Teacher"],
    personalities: ["Elegant", "Romantic", "Emotional"],
    contents: ["Gold jhumkas", "Glitter bangles", "Mehndi cone", "Eid Mubarak card"],
  },
  p14c: {
    occasions: ["Eid"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Funny", "Romantic"],
    contents: ["Purple bangles", "Bittens chocolate", "Eid greeting card"],
  },
  p14d: {
    occasions: ["Eid"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Eid gift boxes", "Jhumka earrings", "Bittens chocolate"],
  },
  p14e: {
    occasions: ["Eid"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Jhumka earrings", "Bittens chocolate", "Happy Eid card"],
  },
  p14f: {
    occasions: ["Eid"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Elegant", "Funny"],
    contents: ["Jhumka earrings", "Black bangles", "Cocomo", "Mehndi cone"],
  },
  p14g: {
    occasions: ["Eid"],
    recipients: ["Friend", "Sibling", "Mom"],
    personalities: ["Funny", "Romantic"],
    contents: ["Cocomo biscuits", "Jhumka earrings", "Happy Eid card"],
  },
  p14h: {
    occasions: ["Eid"],
    recipients: ["Friend", "Sibling", "Mom", "Partner"],
    personalities: ["Elegant", "Romantic"],
    contents: ["Purple bangles", "Navy earrings", "Bittens chocolate", "Mehndi cone"],
  },
  p15: {
    occasions: ["Birthday"],
    recipients: ["Friend", "Sibling", "Mom", "Partner", "Teacher"],
    personalities: ["Funny", "Romantic"],
    contents: ["Noodles", "Gluco Teddy", "Colourful pens", "Scrunchie", "Birthday card"],
  },
  p16: {
    occasions: ["Birthday"],
    recipients: ["Mom", "Partner", "Friend"],
    personalities: ["Romantic", "Elegant", "Emotional"],
    contents: ["Custom bento cake", "Butterfly fairy-lights bouquet"],
  },
  p16b: {
    occasions: ["Birthday"],
    recipients: ["Friend", "Sibling", "Partner"],
    personalities: ["Funny", "Romantic"],
    contents: ["Dairy Milk bars", "Red roses", "Maroon satin bow"],
  },
  p16c: {
    occasions: ["Birthday"],
    recipients: ["Friend", "Sibling"],
    personalities: ["Funny"],
    contents: ["Snack treats", "Gel pens", "Scrunchies", "Birthday card"],
  },
  p16d: {
    occasions: ["Birthday"],
    recipients: ["Friend", "Sibling", "Partner", "Mom"],
    personalities: ["Romantic", "Elegant", "Emotional"],
    contents: ["Blue Lady perfume", "Dream chocolates", "Polaroids", "Birthday banner"],
  },
  p16e: {
    occasions: ["Birthday"],
    recipients: ["Partner", "Friend", "Sibling"],
    personalities: ["Romantic", "Emotional"],
    contents: ["Song lyric card", "Rose necklace", "Memory scroll", "Birthday banner"],
  },
  p16f: {
    occasions: ["Birthday"],
    recipients: ["Friend", "Sibling", "Partner"],
    personalities: ["Funny", "Emotional", "Romantic"],
    contents: ["Polaroid photo bouquet", "Snack basket", "Happy birthday card"],
  },
};

function who(recipient: Recipient): string {
  if (recipient === "Mom") return "your mom";
  if (recipient === "Partner") return "your partner";
  if (recipient === "Sibling") return "your sibling";
  if (recipient === "Teacher") return "your teacher";
  return "your friend";
}

function occasionLine(occasion: Occasion): string {
  if (occasion === "Just Because") return "a just-because gift";
  if (occasion === "Sorry") return "a sorry gift";
  return `a ${occasion.toLowerCase()} gift`;
}

function toSuggested(product: Product): SuggestedGift {
  return {
    productId: product.id,
    giftName: product.name,
    description: product.description,
    estimatedPrice: `Rs ${product.price.toLocaleString()}`,
    imageUrl: product.imageUrl,
    contents: GIFT_MATCH[product.id]?.contents ?? [product.description],
  };
}

export function catalogForQuiz(answers: QuizAnswers) {
  const maxBudget = BUDGET_MAX[answers.budget] ?? 2000;
  return PRODUCTS.filter(
    (product) =>
      !SKIP_IDS.has(product.id) &&
      !product.customizable &&
      product.price <= maxBudget &&
      fitsGender(product.id, answers.gender),
  ).map((product) => ({
    id: product.id,
    name: product.name,
    category: product.category,
    price: product.price,
    description: product.description,
    contents: GIFT_MATCH[product.id]?.contents ?? [],
  }));
}

export function buildRecommendationFromIds(
  answers: QuizAnswers,
  productIds: string[],
  explanation?: string,
): AIRecommendation | null {
  const seen = new Set<string>();
  const picked: Product[] = [];
  for (const id of productIds) {
    const product = PRODUCTS.find((p) => p.id === id);
    if (!product || SKIP_IDS.has(product.id) || seen.has(product.id)) continue;
    if (!fitsGender(product.id, answers.gender)) continue;
    seen.add(product.id);
    picked.push(product);
  }
  if (picked.length === 0) return null;

  const fallback = getRecommendation(answers);
  const extras = [fallback, ...fallback.alternatives]
  .map((gift) => PRODUCTS.find((p) => p.id === gift.productId))
  .filter((product): product is Product => {
    if (!product) return false;
    return !seen.has(product.id);
  });
  while (picked.length < 3 && extras.length > 0) {
    const next = extras.shift()!;
    seen.add(next.id);
    picked.push(next);
  }

  const [primary, ...rest] = picked;
  return {
    id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...toSuggested(primary),
    occasionTag: answers.occasion,
    alternatives: rest.slice(0, 2).map(toSuggested),
    explanation:
      explanation?.trim() ||
      `This is ${occasionLine(answers.occasion)} for ${who(answers.recipient)}. They like ${answers.personality.toLowerCase()} gifts, your budget is ${answers.budget}, and this pick suits a ${answers.gender.toLowerCase()} recipient.`,
  };
}

export interface GeminiGiftIdea {
  giftName: string;
  description?: string;
  contents: string[];
  price: number;
}

export function buildRecommendationFromIdeas(
  answers: QuizAnswers,
  ideas: GeminiGiftIdea[],
  explanation?: string,
): AIRecommendation | null {
  const cleaned = ideas
    .map((idea) => ({
      giftName: String(idea.giftName ?? "").trim(),
      description: String(idea.description ?? "").trim(),
      contents: (Array.isArray(idea.contents) ? idea.contents : [])
        .map((item) => String(item).trim())
        .filter(Boolean),
      price: Number(idea.price),
    }))
    .filter((idea) => idea.giftName && idea.contents.length > 0 && idea.price > 0)
    .slice(0, 3);

  if (cleaned.length === 0) return null;

  const toGift = (idea: (typeof cleaned)[number]): SuggestedGift => ({
    giftName: idea.giftName,
    description: idea.description,
    estimatedPrice: `Rs ${idea.price.toLocaleString()}`,
    imageUrl: "",
    contents: idea.contents,
  });

  const [primary, ...rest] = cleaned;
  return {
    id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...toGift(primary),
    occasionTag: answers.occasion,
    alternatives: rest.map(toGift),
    explanation:
      explanation?.trim() ||
      `This is ${occasionLine(answers.occasion)} for ${who(answers.recipient)}. They like ${answers.personality.toLowerCase()} gifts, and your budget is ${answers.budget}.`,
  };
}

function scoreProduct(product: Product, answers: QuizAnswers, maxBudget: number): number {
  const match = GIFT_MATCH[product.id];
  if (!match || SKIP_IDS.has(product.id) || product.price > maxBudget) return -1;
  if (!fitsGender(product.id, answers.gender)) return -1;

  let score = 0;
  if (match.occasions.includes(answers.occasion)) score += 50;
  else if (product.category === answers.occasion) score += 40;
  if (match.recipients.includes(answers.recipient)) score += 30;
  if (match.personalities.includes(answers.personality)) score += 25;

  const closeness = 1 - Math.abs(product.price - maxBudget) / maxBudget;
  score += Math.round(closeness * 15);

  if (answers.occasion === "Eid" && product.category === "Eid") score += 20;
  if (answers.occasion === "Birthday" && product.category === "Birthday") score += 20;
  if (answers.recipient === "Teacher" && (product.id === "p12b" || product.id === "p4b" || product.id === "p14")) {
    score -= 40;
  }

  return score;
}

export function getRecommendation(answers: QuizAnswers): AIRecommendation {
  const maxBudget = BUDGET_MAX[answers.budget] ?? 2000;
  const ranked = PRODUCTS.map((product) => ({
    product,
    score: scoreProduct(product, answers, maxBudget),
  }))
    .filter((row) => row.score >= 0)
    .sort((a, b) => b.score - a.score || a.product.price - b.product.price);

  const pool =
    ranked.length > 0
      ? ranked
      : PRODUCTS.filter((p) => GIFT_MATCH[p.id] && !SKIP_IDS.has(p.id) && fitsGender(p.id, answers.gender))
          .sort((a, b) => a.price - b.price)
          .map((product) => ({ product, score: 0 }));

  const pick = pool[0].product;
  const alternatives = pool.slice(1, 3).map((row) => toSuggested(row.product));

  return {
    id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...toSuggested(pick),
    occasionTag: answers.occasion,
    alternatives,
    explanation: `This is ${occasionLine(answers.occasion)} for ${who(answers.recipient)}. They like ${answers.personality.toLowerCase()} gifts, your budget is ${answers.budget}, and these picks suit a ${answers.gender.toLowerCase()} recipient.`,
  };
}
