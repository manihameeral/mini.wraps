import { postCodeCity, postPlaces } from "../data/pakistanPost.ts";

function norm(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(pakistan|punjab|sindh|balochistan|khyber pakhtunkhwa|kpk|islamabad capital territory|azad jammu and kashmir|gilgit baltistan)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const placeAliases: Record<string, string> = {
  "wah cantt": "wah cantonment",
  wahcantt: "wah cantonment",
};

function codesFor(city: string) {
  const key = placeAliases[norm(city)] ?? norm(city);
  if (postPlaces[key]) return postPlaces[key];
  const shorter = key.replace(/ city$/, "");
  if (shorter !== key && postPlaces[shorter]) return postPlaces[shorter];
  return null;
}

export function postalCodeError(code: string | undefined, city?: string): string | null {
  const value = code?.trim() ?? "";
  const place = city?.trim() ?? "";
  if (!value) return "Postal code is missing.";
  if (!/^[1-9]\d{4}$/.test(value)) return "Postal code must be 5 digits.";
  if (!place) return "Enter the city so the postal code can be checked.";
  const codes = codesFor(place);
  if (!codes) return `Check the spelling of ${place}. That city is not in the Pakistan Post list.`;
  if (codes.includes(value)) return null;
  const owner = postCodeCity[value];
  if (codes.length <= 3) {
    const expected = codes.join(" or ");
    return owner
      ? `${value} belongs to ${owner}. ${place} uses ${expected}.`
      : `${place} uses ${expected}.`;
  }
  if (owner) return `${value} belongs to ${owner}. Check the postal code for ${place}.`;
  return `${value} is not a Pakistan Post code for ${place}.`;
}

const QUESTION_WORDS = new Set([
  "what", "your", "this", "that", "with", "from", "have", "free", "when", "will", "does",
  "much", "shipping", "order", "orders", "gift", "gifts", "about", "where", "status",
  "cancel", "refund", "payment", "postal", "code", "codes", "price", "stock", "shop",
  "please", "help", "hello", "there", "their", "they", "want", "need", "like", "some",
  "show", "tell", "know", "just", "into", "over", "under", "than", "then", "also", "only",
  "open", "page", "mini", "wraps", "cash", "delivery", "which", "right", "wrong", "city",
  "check", "list", "many", "pakistan",
]);

function placeLabel(phrase: string) {
  return phrase.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

export function postalNotes(question: string): string[] {
  const codes = [...new Set(question.match(/\b[1-9]\d{4}\b/g) ?? [])].slice(0, 3);
  let text = norm(question);
  for (const [from, to] of Object.entries(placeAliases)) text = text.split(from).join(to);
  const words = text.split(" ").filter(Boolean);
  const used = new Set<number>();
  const places: Array<{ label: string; codes: readonly string[] }> = [];

  for (let len = Math.min(4, words.length); len >= 1; len -= 1) {
    for (let i = 0; i <= words.length - len; i += 1) {
      if (places.length >= 3) break;
      if (Array.from({ length: len }, (_, offset) => used.has(i + offset)).some(Boolean)) continue;
      const phrase = words.slice(i, i + len).join(" ");
      if (len === 1 && (phrase.length < 4 || QUESTION_WORDS.has(phrase))) continue;
      const found = codesFor(phrase);
      if (!found) continue;
      for (let offset = 0; offset < len; offset += 1) used.add(i + offset);
      places.push({ label: placeLabel(phrase), codes: found });
    }
  }

  if (codes.length === 1 && places.length === 1) {
    const err = postalCodeError(codes[0], places[0].label);
    return [err ?? `${codes[0]} is a Pakistan Post code for ${places[0].label}.`];
  }

  const notes: string[] = [];
  for (const code of codes) {
    const owner = postCodeCity[code];
    notes.push(owner ? `${code} belongs to ${owner}.` : `${code} is not in the Pakistan Post list.`);
  }
  for (const place of places) {
    if (place.codes.length <= 3) notes.push(`${place.label} uses ${place.codes.join(" or ")}.`);
    else {
      notes.push(
        `${place.label} has ${place.codes.length} Pakistan Post codes. Checkout accepts any of them, such as ${place.codes.slice(0, 5).join(", ")}.`,
      );
    }
  }
  return notes;
}
