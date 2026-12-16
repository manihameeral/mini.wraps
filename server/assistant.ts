import { PAYMENT_ACCOUNTS } from "../src/data/paymentAccounts.js";
import { CATEGORIES, FREE_SHIPPING_FROM, SHIPPING, type Category } from "../src/data/products.js";
import { formatRs } from "../src/lib/cn.js";
import { postalNotes } from "../src/lib/postal.js";
import { listOrdersForUser, listProducts, userForToken, type CatalogProduct, type StoredOrder } from "./db.js";
import { listCoupons, listVisibleDeals } from "./offers.js";
import { mostlyEnglish, speakAnswer } from "./assistantSpeak.js";

const MODELS = ["gemini-2.5-flash", "gemini-3.5-flash-lite"];
const CANCEL_WINDOW_MS = 24 * 60 * 60 * 1000;
const RECENT = new Map<string, number[]>();

const CATEGORY_WORDS: Array<[Category, string[]]> = [
  ["Gift Boxes", ["gift boxes", "gift box", "گفٹ باکس"]],
  ["Baskets", ["baskets", "basket", "باسکٹ"]],
  ["Bouquets", ["bouquets", "bouquet", "flowers", "flower", "phoolon", "phool", "بوکے", "پھول"]],
  ["Custom Hampers", ["custom hampers", "custom hamper", "hampers", "hamper", "ہیمپر"]],
  ["Eid", ["eid", "عید"]],
  ["Birthday", ["birthday", "برتھ"]],
];

const INTENT = new Set([
  "lowest", "cheapest", "cheap", "highest", "expensive", "price", "prices", "stock",
  "available", "cost", "much", "kitna", "kitni", "sasta", "sasti", "show", "tell",
  "which", "best", "under", "below", "within", "budget", "rs", "pkr", "some", "please",
]);

const STOP = new Set([
  "the", "and", "for", "you", "your", "with", "what", "how", "can", "are", "does", "have",
  "has", "this", "that", "from", "about", "please", "show", "tell", "much", "many", "any",
  "mini", "wraps", "gift", "gifts", "under", "below", "within", "budget", "price", "cost",
  "rs", "pkr", "in", "of", "to", "a", "is", "me", "my", "do", "we", "it",
]);

export type AssistantLink = { label: string; to: string };
export type AssistantMessage = { role: "user" | "assistant"; text: string };
export type ShopLanguage = "en" | "ur" | "roman";

function looksRoman(question: string) {
  const hits = question.toLowerCase().match(/\b(kya|hai|hain|hoon|aap|aapki|aapke|aapko|mujhe|mera|meri|mere|kaise|kahan|kahaan|kitna|kitne|kitni|sakte|sakta|sakti|chahiye|nahi|nahin|liye|shamil|mojood|tayyar|rabta|qeemat|qimat|batao|bataein|bhej|shehar|lagte|lagta|pohanch|pohancha|wapas|tabdeeli|jawab|sawal|karte|karti|doon|dein|karein)\b/g);
  return (hits?.length ?? 0) >= 2;
}

function voiceAsked(question: string): ShopLanguage | null {
  if (/roman urdu|رومن اردو/i.test(question)) return "roman";
  if ((/اردو میں|in urdu|urdu mein/i.test(question)) && !/roman/i.test(question)) return "ur";
  return null;
}

export function isVoiceSwitch(question: string) {
  return voiceAsked(question) != null && /\b(repeat|explain|dobara|samjha|bata|samjhao)\b|دوبارہ|سمجھا/i.test(question);
}

function shopLanguage(value: unknown, question: string): ShopLanguage {
  const asked = voiceAsked(question);
  if (asked) return asked;
  if (/[\u0600-\u06FF]/.test(question)) return "ur";
  if (value === "ur") return "ur";
  if (value === "roman" || looksRoman(question)) return "roman";
  return "en";
}

function voiceOf(language: ShopLanguage) {
  if (language === "ur") {
    return "Write the answer and every link label in Urdu script. Use digits 0-9, not Urdu numerals. Keep gift names, codes, and rupee amounts exactly. Do not write English sentences.";
  }
  if (language === "roman") {
    return `Write the answer and every link label in Roman Urdu: everyday Pakistani Urdu in Latin letters, the way a customer types. Use words such as aap, hai, hain, kya, kaise, kahan, mein, ke liye, kar sakte hain, nahi. Do not write English sentences. Do not use Urdu script. Use digits 0-9. Keep every number, gift name, code, and email exactly.
Example: "Shipping is Rs 300. It is free from Rs 10,000." becomes "Shipping Rs 300 hai. Rs 10,000 ya us se zyada par shipping free hai."`;
  }
  return "Write the answer and every link label in English. Use digits 0-9. Keep gift names in their shop spelling.";
}

type Match = { product: CatalogProduct; score: number };

const holder = PAYMENT_ACCOUNTS[0];

function cleanMessages(input: unknown): AssistantMessage[] {
  if (!Array.isArray(input)) return [];
  const messages: AssistantMessage[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const record = item as { role?: unknown; text?: unknown };
    const text = typeof record.text === "string" ? record.text.trim().slice(0, 8000) : "";
    if (!text) continue;
    messages.push({ role: record.role === "assistant" ? "assistant" : "user", text });
  }
  return messages.slice(-8);
}

function allowed(recentKey: string) {
  const now = Date.now();
  const hits = (RECENT.get(recentKey) ?? []).filter((time) => now - time < 10 * 60 * 1000);
  if (hits.length >= 120) {
    RECENT.set(recentKey, hits);
    return false;
  }
  hits.push(now);
  RECENT.set(recentKey, hits);
  return true;
}

function when(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Karachi",
  }).format(date);
}

function statusLabel(order: StoredOrder) {
  if (order.status === "processing" && order.paymentProof) return "Awaiting confirmation";
  if (order.status === "processing") return "Processing";
  if (order.status === "confirmed") return "Confirmed";
  if (order.status === "delivered") return "Delivered";
  if (order.status === "cancelled") return "Cancelled";
  return "Refunded";
}

function canCancel(order: StoredOrder) {
  if (order.status === "delivered" || order.status === "cancelled" || order.status === "refunded") return false;
  const placed = new Date(order.placedAt).getTime();
  return Number.isFinite(placed) && Date.now() - placed <= CANCEL_WINDOW_MS;
}

function retrievalText(messages: AssistantMessage[]) {
  const current = messages[messages.length - 1]?.text ?? "";
  const earlier = messages.filter((message) => message.role === "user");
  const previous = earlier.length > 1 ? earlier[earlier.length - 2].text : "";
  if (!previous) return current;
  const followUp =
    /^(and|what about|how about|the|that|it|this|cheaper|those|them|agar|phr|phir|warna|to|wo|us)\b/i.test(current.trim()) ||
    (/\b(code|coupon)\b/i.test(current) && /\b(code|coupon)\b/i.test(previous));
  if (followUp) return `${previous}. ${current}`;
  return current;
}

function couponSentence() {
  const active = listCoupons().filter((coupon) => coupon.active);
  if (!active.length) return "There is no coupon code listed right now. The coupon box at checkout can be left empty.";
  const listed = active.map((coupon) => `${coupon.code} is ${Math.round(coupon.off * 100)} percent off`).join(", and ");
  return `The coupon code is ${listed}. Enter it at checkout. If you do not have a code, leave that box empty and place the order. A code that is not listed is not applied.`;
}

function asksCatalogCount(question: string) {
  return /\b(how many|kitne|kitni|number of|total)\b/i.test(question) && /\b(products?|gifts?|items?)\b/i.test(question);
}

function categoryOf(question: string) {
  const text = question.toLowerCase();
  for (const [category, words] of CATEGORY_WORDS) {
    if (!words.some((word) => text.includes(word))) continue;
    const filler = new Set([
      ...INTENT,
      "kya", "hai", "hain", "hoon", "aap", "aapki", "aapke", "aapko", "mujhe", "mera", "meri", "mere",
      "apna", "apni", "apne", "kaise", "kahan", "kahaan", "kitna", "kitne", "kitni", "kon", "kaun", "si",
      "mein", "kar", "karte", "karti", "karna", "sakta", "sakti", "sakte", "nahi", "nahin", "aur", "yeh",
      "woh", "liye", "bhi", "wali", "wale", "wala", "dekh", "paas", "batao", "dikhao", "chahiye", "banate",
      "banati", "dete", "deti", "available", "mojood", "shamil", "please", "can", "have", "has", "you",
      "your", "do", "does", "make", "made", "there", "any", "our", "with", "are", "this", "that",
    ]);
    const extra = wordsOf(question).some(
      (word) => !/^\d+$/.test(word) && !filler.has(word) && !words.some((label) => label.includes(word)),
    );
    if (extra) return null;
    return category;
  }
  return null;
}

function budgetOf(question: string) {
  const match = question.match(/\b(?:under|below|within|budget)\s+(?:rs\.?\s*)?(\d[\d,]*)/i);
  if (!match) return null;
  const amount = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(amount) ? amount : null;
}

function wordsOf(question: string) {
  return question
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 2 && !STOP.has(word));
}

function scoreProduct(product: CatalogProduct, words: string[]) {
  const name = product.name.toLowerCase();
  const category = product.category.toLowerCase();
  const tags = (product.tags ?? []).join(" ").toLowerCase();
  const details = (product.details ?? []).join(" ").toLowerCase();
  const description = product.description.toLowerCase();
  let score = 0;
  for (const word of words) {
    if (name === word) score += 8;
    else if (name.includes(word)) score += 4;
    if (category.includes(word)) score += 2;
    if (tags.includes(word)) score += 2;
    if (details.includes(word)) score += 2;
    if (description.includes(word)) score += 1;
  }
  return score;
}

function matchProducts(question: string, products: CatalogProduct[]) {
  const category = categoryOf(question);
  const budget = budgetOf(question);
  const words = wordsOf(question);
  let pool = products;
  if (category) pool = pool.filter((product) => product.category === category || product.alsoIn?.includes(category));
  if (budget != null) pool = pool.filter((product) => product.price <= budget && product.stock > 0);
  if (category || budget != null) {
    return pool
      .map((product) => ({ product, score: scoreProduct(product, words) + 1 }))
      .sort((a, b) => b.score - a.score || a.product.price - b.product.price)
      .slice(0, 6);
  }
  const ranked = pool
    .map((product) => ({ product, score: scoreProduct(product, words) }))
    .filter((match) => match.score >= 4)
    .sort((a, b) => b.score - a.score || a.product.price - b.product.price);
  const best = ranked[0]?.score ?? 0;
  return ranked.filter((match) => match.score >= best - 1).slice(0, 6);
}

function productLine(product: CatalogProduct) {
  const inside = (product.details ?? []).slice(0, 4).join(", ");
  const about = product.description.replace(/\s+/g, " ").trim().slice(0, 140);
  const stock = product.stock > 0 ? `in stock ${product.stock}` : "out of stock";
  return `${product.name} | id ${product.id} | ${product.category} | Rs ${product.price} | ${stock} | ${about}${inside ? ` | inside: ${inside}` : ""} | /product/${product.id}`;
}

function orderSentence(
  order: StoredOrder & { history: Array<{ status: StoredOrder["status"]; createdAt: string }> },
) {
  const items = order.items.map((item) => `${item.name} x${item.quantity}`).join(", ");
  const history = order.history.map((event) => `${statusLabel({ ...order, status: event.status, paymentProof: undefined })} at ${when(event.createdAt)}`).join(", ");
  const cancel = canCancel(order)
    ? "The customer can still cancel it from the Orders page."
    : "It can no longer be cancelled in the app.";
  return `Order ${order.id} | ${items} | total Rs ${order.total} | ${order.paymentMethod} | ${statusLabel(order)} | placed ${when(order.placedAt)} | city ${order.deliveryCity ?? "not recorded"} | postal ${order.deliveryPostalCode ?? "not recorded"} | history: ${history} | ${cancel}`;
}

function policyText() {
  return [
    `Shipping is Rs ${SHIPPING} per order. Shipping is free from Rs ${FREE_SHIPPING_FROM}.`,
    "Standard delivery is estimated at 4 to 5 business days. Same-day delivery applies only when mini.wraps confirms it.",
    "Payment methods are JazzCash, Sadapay, and Cash on Delivery.",
    `JazzCash and Sadapay are paid in full to ${holder.holder}, ${holder.number}.`,
    "Cash on Delivery needs a 50 percent advance by JazzCash or Sadapay before dispatch. The rest is paid when the gift arrives.",
    "A customer can cancel an order within 24 hours of placing it, before it is delivered, from the Orders page.",
    "If JazzCash or Sadapay is cancelled within 24 hours, before the gift is made, the full amount is sent back to the same number. Cash on delivery has nothing to return. After the gift is being made, or after delivery, the payment is not refunded unless the gift arrives damaged. A damaged gift can be reported within 7 days.",
    "This assistant cannot place, cancel, or refund an order.",
    "Cakes need at least 3 days of notice. Custom hamper deals need at least 1 week.",
    "Checkout accepts a postal code only when it belongs to that city on the Pakistan Post list.",
    siteGuide(),
  ].join("\n");
}

function siteGuide() {
  return [
    "Website: mini.wraps is Maniha Meeral's gift shop. Anyone can browse. Sign in to check out, see orders, and keep a wishlist.",
    "Home is /. It shows the shop and how a gift is chosen, customized, wrapped by hand, and delivered.",
    "Shop is /shop. Categories are Gift Boxes, Baskets, Bouquets, Custom Hampers, Eid, Birthday, and Deals. Open a gift for its price, what is inside, reviews, Add to cart, and Add to wishlist.",
    "Customize is /customize. The customer picks flowers, chocolates, ribbon, and add-ons, writes a message, and can attach photos for a memory box or collage. Each choice shows its price on that page. Do not invent those prices.",
    "Cart is /cart, also opened from the bag icon. Checkout is /checkout and needs an account. Checkout asks for name, phone, address, city, and a postal code that matches the city. A coupon code can be entered there. The shop checks the code. Do not invent a discount.",
    "Orders is /orders. Open an order card for the gifts, tracking, delivery, and payment. Cancel is inside that card when it is still allowed.",
    "Wishlist is /wishlist. The heart on a gift saves it in this browser.",
    "Profile is /profile, the Account Centre. It has personal details, dark mode for this browser, orders, wishlist, the FAQ, contact, and sign out.",
    "Personal details are /profile/details. The customer can change the profile picture. Email is shown there. A password account changes the password at /change-password. An account signed in with Google has no password on mini.wraps.",
    "Sign in is /login. Create an account is /signup.",
    "FAQ is /faq, also linked as About. It covers orders, WrapWise, payment, gifts, contact, and the policies. Terms are /faq#terms. Privacy is /faq#privacy and /privacy. Shipping policy is /faq#shipping.",
    "Contact is /contact. Email manihameeral@gmail.com or Instagram @mini.wraps, from 10 AM to 10 PM.",
    "WrapWise is /ai, a quiz about the recipient, gender, age, region and location, occasion, personality, interest, and budget. Budgets are Rs 1000, Rs 2000, Rs 3000, or Rs 5000+. It suggests two gifts from the shop and two original ideas that are not sold in the shop. The guide is /ai-guide. An idea can be opened or added to the cart.",
    "Ask mini.wraps is this chat. It answers how the website works, gifts and prices, shop rules, and the signed-in customer's own orders.",
  ].join("\n");
}

function pageLink(to: string, label: string): AssistantLink {
  return { label, to };
}

function aboutProducts(question: string, matches: Match[]) {
  if (/\b(how do i|how to|how can i|where do i|where is my|sign in|log in|login|sign up|signup|password|wishlist|dark mode|coupon|shipping|delivery|deliver|payment|pay|jazzcash|sadapay|cod|refund|cancel|track|tracking|status|order|orders|customi[sz]e|postal|postcode|post code|zip|contact|email|instagram|wrapwise|privacy|terms|profile|account|return|exchange|choose|replace|handwritten|note|card|colour|color|theme|inspiration|picture|wrap|presentation|included|inside|damaged|address|sender|anonymous)\b/i.test(question)) {
    return false;
  }
  if (/what is included|kya kya shamil|more pictures|mazeed pictures|order ka status|apne order|andar|cheezen|shamil hai|منتخب|تبدیل|نوٹ|کارڈ|رنگ|تصویر|پیک|کسٹم|شامل/.test(question)) return false;
  if (matches.length > 0) return true;
  if (categoryOf(question)) return true;
  if (budgetOf(question) != null) return true;
  return /\b(price|prices|stock|cheapest|lowest|deal|deals|offer|offers|discount|catalog|categories|category|qeemat|qimat)\b/i.test(question) || /قیمت|اسٹاک|ڈسکاؤنٹ/.test(question);
}

function productLinks(question: string, matches: Match[], links: AssistantLink[]) {
  if (!aboutProducts(question, matches)) return [];
  return links.filter((link) => link.to.startsWith("/product/") || link.to.startsWith("/deal/"));
}

const KIND: Record<Category, string> = {
  "Gift Boxes": "gift box",
  Baskets: "basket",
  Bouquets: "bouquet",
  "Custom Hampers": "custom hamper",
  Eid: "Eid gift",
  Birthday: "birthday gift",
};

function asksLowest(question: string) {
  return /\b(lowest|cheapest|cheap|sasta|sasti)\b/i.test(question);
}

function asksHighest(question: string) {
  return /\b(highest|expensive)\b/i.test(question);
}

function listNames(names: string[]) {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

function catalogAnswer(
  question: string,
  products: CatalogProduct[],
  deals: ReturnType<typeof listVisibleDeals>,
  matches: Match[],
) {
  if (!aboutProducts(question, matches)) return null;
  if (/complete collection|kahan dekh|مکمل کلیکشن/i.test(question)) return null;
  if (/\b(sell|catalog|categories|category)\b/i.test(question) && !categoryOf(question) && !asksLowest(question) && !asksHighest(question)) {
    return null;
  }

  if (/\b(deal|deals|offer|offers)\b/i.test(question) && !categoryOf(question)) {
    if (!deals.length) return { answer: "There is no offer listed right now.", links: [] as AssistantLink[] };
    const shown = deals.slice(0, 3);
    return {
      answer: shown.map((deal) => `${deal.title} is ${deal.price ?? "listed on the offer page"}.`).join(" "),
      links: shown.map((deal) => pageLink(`/deal/${deal.id}`, deal.title)),
    };
  }

  const category = categoryOf(question);
  let pool = category ? products.filter((product) => product.category === category || product.alsoIn?.includes(category)) : products;
  const budget = budgetOf(question);
  if (budget != null) pool = pool.filter((product) => product.price <= budget);
  const kind = category ? KIND[category] : "gift";

  if (asksLowest(question) || asksHighest(question)) {
    const available = pool
      .filter((product) => product.stock > 0)
      .sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
    if (!available.length) return { answer: `There is no ${kind} in stock right now.`, links: [] as AssistantLink[] };
    const high = asksHighest(question) && !asksLowest(question);
    const price = high ? available[available.length - 1].price : available[0].price;
    const ties = (high ? [...available].reverse() : available).filter((product) => product.price === price).slice(0, 3);
    const named = listNames(ties.map((product) => product.name));
    const word = high ? "highest" : "lowest";
    const answer = ties.length === 1
      ? `The ${word} price for a ${kind} is ${formatRs(price)}. ${named} is ${formatRs(price)} and in stock.`
      : `The ${word} price for a ${kind} is ${formatRs(price)}. ${named} are each ${formatRs(price)} and in stock.`;
    return { answer, links: ties.map((product) => pageLink(`/product/${product.id}`, product.name)) };
  }

  if (category) {
    const shown = pool
      .filter((product) => product.stock > 0)
      .sort((a, b) => a.price - b.price || a.name.localeCompare(b.name))
      .slice(0, 3);
    if (!shown.length) return { answer: `There is no ${kind} in stock right now.`, links: [] as AssistantLink[] };
    const lines = shown.map((product) => `${product.name} is ${formatRs(product.price)}, ${product.stock} in stock.`);
    return {
      answer: `${category} include ${listNames(shown.map((product) => product.name))}. ${lines.join(" ")}`,
      links: shown.map((product) => pageLink(`/product/${product.id}`, product.name)),
    };
  }

  const best = matches[0]?.score ?? 0;
  const picked = matches.filter((match) => match.score === best).slice(0, 3);
  if (picked.length) {
    const lines = picked.map((match) => {
      const stock = match.product.stock > 0 ? `${match.product.stock} in stock` : "out of stock";
      return `${match.product.name} is ${formatRs(match.product.price)}, ${stock}.`;
    });
    return {
      answer: lines.join(" "),
      links: picked.map((match) => pageLink(`/product/${match.product.id}`, match.product.name)),
    };
  }

  if (/\b(price|prices|stock|cheapest|lowest|highest)\b/i.test(question)) {
    return {
      answer: "Tell me a gift name or a category, such as gift boxes or bouquets, and I will use the price and stock from the shop.",
      links: [] as AssistantLink[],
    };
  }
  return null;
}

function keepsFacts(answer: string, source: string) {
  const has = (text: string, value: string) => text.includes(value) || text.includes(value.replace(/,/g, ""));
  return grounded(answer, source) && numbersIn(source).every((value) => has(answer, value));
}

function safeLinks(links: AssistantLink[], products: CatalogProduct[], dealIds: Set<string>) {
  const pages: Record<string, string> = {
    "/": "Home",
    "/shop": "Shop",
    "/customize": "Customize",
    "/cart": "Cart",
    "/checkout": "Checkout",
    "/orders": "Orders",
    "/faq": "FAQ",
    "/contact": "Contact",
    "/ai": "WrapWise",
    "/ai-guide": "WrapWise guide",
    "/privacy": "Privacy",
    "/wishlist": "Wishlist",
    "/login": "Sign in",
    "/signup": "Create account",
    "/profile": "Profile",
    "/profile/details": "Personal details",
    "/change-password": "Change password",
    "/faq#terms": "Terms",
    "/faq#privacy": "Privacy policy",
    "/faq#shipping": "Shipping policy",
  };
  const productIds = new Set(products.map((product) => product.id));
  const kept: AssistantLink[] = [];
  for (const link of links) {
    if (!link.to.startsWith("/") || link.to.startsWith("//") || kept.some((item) => item.to === link.to)) continue;
    if (pages[link.to]) {
      kept.push(pageLink(link.to, link.label.slice(0, 40) || pages[link.to]));
    } else if (link.to.startsWith("/product/")) {
      const id = link.to.slice("/product/".length);
      if (productIds.has(id)) kept.push(pageLink(link.to, link.label.slice(0, 40) || "Gift"));
    } else if (link.to.startsWith("/deal/")) {
      const id = link.to.slice("/deal/".length);
      if (dealIds.has(id)) kept.push(pageLink(link.to, link.label.slice(0, 40) || "Offer"));
    }
    if (kept.length >= 4) break;
  }
  return kept;
}

function localAnswer(
  question: string,
  matches: Match[],
  orders: ReturnType<typeof listOrdersForUser>,
  signedIn: boolean,
  deals: ReturnType<typeof listVisibleDeals>,
  productCount: number,
) {
  const text = question.toLowerCase();
  if (asksCatalogCount(question)) {
    return {
      answer: `The shop has ${productCount} gifts: ${CATEGORIES.join(", ")}.`,
      links: [pageLink("/shop", "Shop")],
    };
  }
  const postal = postalNotes(question);
  const asksPostal = /\b(postal|postcode|post code|zip)\b/i.test(question);
  if ((asksPostal || postal.length > 0) && (asksPostal || /\b[1-9]\d{4}\b/.test(question))) {
    const answer = postal.length
      ? `${postal.join(" ")} Checkout checks the code against the city before the order is confirmed.`
      : "Checkout confirms the order only when the postal code belongs to that city on the Pakistan Post list.";
    return { answer, links: [pageLink("/checkout", "Checkout")] };
  }

  const bank = bankAnswer(text);
  if (bank) return bank;

  const asksOrder =
    /\b(my order|orders|track|tracking|cancel|refund|delivered|status)\b/i.test(text) ||
    /\bwhere is my order\b/i.test(text) ||
    /mera order|meri order|order nahi|nahi pohanch|pohancha|dispatch ho gaya|ٹریکنگ|اسٹیٹس|منسوخ|ریفنڈ/.test(text);
  if (asksOrder) {
    if (!signedIn) {
      return {
        answer: "Sign in to see your own orders. I can then tell you the status, when it changed, and whether you can still cancel.",
        links: [pageLink("/login", "Sign in"), pageLink("/orders", "Orders")],
      };
    }
    if (orders.length === 0) {
      return {
        answer: "You do not have an order yet. After you place one, its status shows on the Orders page.",
        links: [pageLink("/shop", "Shop"), pageLink("/orders", "Orders")],
      };
    }
    const lines = orders.slice(0, 3).map((order) => {
      const names = order.items.map((item) => item.name).join(", ");
      const cancel = canCancel(order) ? "You can still cancel it from Orders." : "It can no longer be cancelled in the app.";
      return `${names} (${order.id.slice(-4)}) is ${statusLabel(order)}, placed ${when(order.placedAt)}. ${cancel}`;
    });
    const refund = /\brefund\b/i.test(text)
      ? " If you paid by JazzCash or Sadapay and cancel within 24 hours, before the gift is made, the full amount is sent back to the same number. Cash on delivery has nothing to return."
      : "";
    return { answer: `${lines.join(" ")}${refund}`, links: [pageLink("/orders", "Orders")] };
  }

  if (/\b(shipping|delivery|deliver)\b/i.test(text) || /ڈیلیوری|شپنگ/.test(text)) {
    if (/\b(how many days|how long|kitne din|kitna time)\b/i.test(text) || /کتنے دن|کتنا وقت/.test(text)) {
      return {
        answer: "Same-day delivery happens only when mini.wraps confirms it. Otherwise, standard delivery is estimated at 4 to 5 business days.",
        links: [pageLink("/faq", "FAQ")],
      };
    }
    if (/\b(my city|your city|which city|mere shehar|mere sheher|kis shehar)\b/i.test(text) || /شہر/.test(text)) {
      return {
        answer: "Checkout confirms the order only when the postal code belongs to that city on the Pakistan Post list.",
        links: [pageLink("/checkout", "Checkout")],
      };
    }
    if (/\b(included|include|separate|extra)\b/i.test(text) || /شامل|الگ/.test(text)) {
      return {
        answer: `Delivery is charged separately from the gift price. Shipping is ${formatRs(SHIPPING)}. It is free from ${formatRs(FREE_SHIPPING_FROM)}.`,
        links: [pageLink("/faq", "FAQ"), pageLink("/cart", "Cart")],
      };
    }
    return {
      answer: `Shipping is ${formatRs(SHIPPING)}. It is free from ${formatRs(FREE_SHIPPING_FROM)}. Standard delivery is estimated at 4 to 5 business days.`,
      links: [pageLink("/faq", "FAQ"), pageLink("/cart", "Cart")],
    };
  }

  if (/\b(jazzcash|sadapay|payment|pay|cod)\b/i.test(text) || /cash on delivery|ادائیگی|کیش آن/.test(text)) {
    return {
      answer: `You can pay by JazzCash, Sadapay, or Cash on Delivery. JazzCash and Sadapay go to ${holder.holder}, ${holder.number}. Cash on Delivery needs a 50 percent advance before dispatch.`,
      links: [pageLink("/faq", "FAQ"), pageLink("/checkout", "Checkout")],
    };
  }

  if (/\bwrapwise\b/i.test(text)) {
    return {
      answer: "WrapWise is the gift quiz. It suggests two gifts from the shop and two original ideas that are not sold here. This chat looks up the shop and your own orders.",
      links: [pageLink("/ai", "WrapWise"), pageLink("/ai-guide", "WrapWise guide")],
    };
  }

  const site = siteAnswer(text);
  if (site) return site;

  if (/\b(contact|email|instagram)\b/i.test(text)) {
    return {
      answer: "Email manihameeral@gmail.com or message Instagram @mini.wraps, from 10 AM to 10 PM.",
      links: [pageLink("/contact", "Contact")],
    };
  }

  if (/jewellery|jewelry|جیولری|gold or silver|sona ya chandi|چاندی|سونے/.test(text)) {
    return {
      answer: "Some gift boxes and baskets include jewellery or a small accessory. mini.wraps does not sell gold or silver jewellery on its own.",
      links: [pageLink("/shop", "Shop")],
    };
  }

  if (/what is included|kya kya shamil|andar kya|what(?:'s| is) inside/.test(text)) {
    const ranked = [...matches].sort((a, b) => b.score - a.score);
    const best = ranked[0];
    const next = ranked[1];
    if (best && best.score >= 6 && (!next || best.score >= next.score + 2)) {
      const inside = (best.product.details ?? []).map((item) => item.trim()).filter(Boolean).slice(0, 6);
      const answer = inside.length
        ? `${best.product.name} includes ${inside.join(", ")}.`
        : `${best.product.name} is listed in the shop. Open its page for what is inside.`;
      return { answer, links: [pageLink(`/product/${best.product.id}`, best.product.name)] };
    }
    return {
      answer: "Open the gift page. What is inside is listed there. Tell me the gift name and I will read it from the shop.",
      links: [pageLink("/shop", "Shop")],
    };
  }

  if (/more pictures|mazeed pictures|more photos|tasveer/.test(text)) {
    return {
      answer: "Open the gift page to see its photos. Tell me the gift name if you want me to point you to that gift.",
      links: [pageLink("/shop", "Shop")],
    };
  }

  if (/\b(sell|catalog|categories|category)\b/i.test(text) || /what do you have|complete collection|kahan dekh|kaun si/i.test(text) || /کلیکشن|فروخت|کیٹیگری/.test(text)) {
    return {
      answer: `The shop has ${CATEGORIES.join(", ")}. Ask for a gift by name and I will give its price and stock. WrapWise can invent an idea if you want something custom.`,
      links: [pageLink("/shop", "Shop"), pageLink("/ai", "WrapWise")],
    };
  }

  if (matches.length > 0) {
    const lines = matches.slice(0, 3).map((match) => {
      const stock = match.product.stock > 0 ? "in stock" : "out of stock";
      return `${match.product.name} is ${formatRs(match.product.price)}, ${stock}.`;
    });
    return {
      answer: lines.join(" "),
      links: matches.slice(0, 3).map((match) => pageLink(`/product/${match.product.id}`, match.product.name)),
    };
  }

  if (/\b(deal|offer|discount)\b/i.test(text) || /ڈسکاؤنٹ|ڈیل/.test(text)) {
    const shown = deals.slice(0, 3);
    const listed = shown.length
      ? shown.map((deal) => `${deal.title}${deal.price ? `, ${deal.price}` : ""}.`).join(" ")
      : "There is no offer listed right now.";
    const withCoupon = /\bdiscount\b/i.test(text) || /ڈسکاؤنٹ/.test(text) ? ` ${couponSentence()}` : "";
    return {
      answer: `${listed}${withCoupon}`,
      links: shown.map((deal) => pageLink(`/deal/${deal.id}`, deal.title)),
    };
  }

  return {
    answer: "mini.wraps is a gift shop. Browse the shop, customize a hamper, or use WrapWise for an idea. Sign in to check out and to see your orders. Ask me how any page works, or ask for a gift, shipping, or your own order.",
    links: [pageLink("/shop", "Shop"), pageLink("/faq", "FAQ")],
  };
}

function bankAnswer(text: string): { answer: string; links: AssistantLink[] } | null {
  const contact = [pageLink("/contact", "Contact")];
  if (/handmade|haath se|ہاتھ سے/.test(text)) {
    return { answer: "Yes. The gifts are handmade, and each one is wrapped by hand.", links: [pageLink("/", "Home")] };
  }
  if (/physical shop|dukaan|dukan|دکان/.test(text)) {
    return { answer: "mini.wraps is an online shop. There is no shop to visit in person. You can order on this website.", links: [pageLink("/shop", "Shop")] };
  }
  if (/jewellery|jewelry|جیولری|سونے|چاندی|gold or silver|sona ya chandi|chandi/.test(text)) {
    return { answer: "Some gift boxes and baskets include jewellery or a small accessory. mini.wraps does not sell gold or silver jewellery on its own.", links: [pageLink("/shop", "Shop")] };
  }
  if (/\bteddy\b|ٹیڈی/.test(text)) {
    if (/bouquet|chocolate|بوکے|چاکلیٹ/.test(text)) {
      return { answer: "Some bouquets include chocolates. A small teddy is inside some gifts and is not sold on its own. Tell me the bouquet name and I will check that gift, or open Customize to build one.", links: [pageLink("/shop", "Shop"), pageLink("/customize", "Customize")] };
    }
    return { answer: "A small teddy is inside some gifts. It is not sold on its own. Ask for a bouquet or a gift box and I will check the shop list.", links: [pageLink("/shop", "Shop")] };
  }
  if (/look exactly|picture jaisi|tasveer jaisi|bilkul picture|تصویر جیسی/.test(text)) {
    return { answer: "A handmade gift can differ a little from the photo in colour or arrangement. The gift page says so when that applies.", links: [pageLink("/shop", "Shop")] };
  }
  if (/prices final|final hain|حتمی|qeemat final|prices are final/.test(text)) {
    return { answer: "The price on a gift page is the shop price. A custom request gets one price from the shop within 12 hours, and that is the price you pay.", links: [pageLink("/shop", "Shop"), pageLink("/customize", "Customize")] };
  }
  if (/advance/.test(text) || /ایڈوانس/.test(text)) {
    return { answer: "Cash on Delivery needs a 50 percent advance by JazzCash or Sadapay before dispatch. JazzCash and Sadapay orders are paid in full.", links: [pageLink("/faq", "FAQ"), pageLink("/checkout", "Checkout")] };
  }
  if (/same-day|same day|urgent|فوری|usi din|ek hi din/.test(text)) {
    return { answer: "Same-day delivery happens only when mini.wraps confirms it. Otherwise, standard delivery is estimated at 4 to 5 business days.", links: [pageLink("/faq", "FAQ")] };
  }
  if (/kitna waqt|کتنا وقت|customized order|custom order tayyar|tayyar hone/.test(text)) {
    return { answer: "Cakes need at least 3 days of notice. Custom hamper deals need at least 1 week. A custom request is priced within 12 hours.", links: [pageLink("/customize", "Customize"), pageLink("/faq", "FAQ")] };
  }
  if (/someone else|doosre shakhs|dusre shakhs|seedha kisi|براہ/.test(text)) {
    return { answer: "At checkout, enter that person's name, phone, and address. The gift can be delivered to someone else.", links: [pageLink("/checkout", "Checkout")] };
  }
  if (/delivery date|delivery ki date|tareekh choose|تاریخ منتخب/.test(text)) {
    return { answer: "Checkout does not ask for a delivery date. Standard delivery is estimated at 4 to 5 business days. Same-day delivery happens only when the shop confirms it.", links: [pageLink("/checkout", "Checkout"), pageLink("/faq", "FAQ")] };
  }
  if (/sender|bhejne wale|بھیجنے|baghair gift|anonymous/.test(text)) {
    return { answer: "You can write the gift note without your name. The shop does not offer a fully anonymous delivery.", links: [pageLink("/customize", "Customize")] };
  }
  if (/tracking id|tracking ki id|ٹریکنگ آئی/.test(text)) {
    return { answer: "Open Orders and then the order card. Tracking shows there when the shop has added it.", links: [pageLink("/orders", "Orders")] };
  }
  if (/address change|change my delivery address|address tabdeeli|pata tabdeel|ایڈریس تبدیل|پتہ تبدیل|پتہ بدل/.test(text)) {
    return { answer: "To change the address, contact the shop before the gift is dispatched. Email manihameeral@gmail.com or Instagram @mini.wraps, from 10 AM to 10 PM.", links: contact };
  }
  if (/modify my order|order mein tabdeeli|us mein tabdeeli|تبلیلی/.test(text)) {
    return { answer: "You can cancel within 24 hours of placing the order, before it is delivered, from the Orders page. To change the gifts, contact the shop before the gift is made.", links: [pageLink("/orders", "Orders"), ...contact] };
  }
  if (/not updating|update nahi|اپڈیٹ نہیں|not arrived|has not arrived|nahi pohanch/.test(text)) {
    return { answer: "Open Orders to see the latest status. If it is late, email manihameeral@gmail.com or message Instagram @mini.wraps, from 10 AM to 10 PM.", links: [pageLink("/orders", "Orders"), ...contact] };
  }
  if (/return|exchange|ریٹرن|ایکسچینج|change my mind|irada badal/.test(text)) {
    return { answer: "You can cancel within 24 hours of placing the order, before delivery. After the gift is being made, or after delivery, the payment is not refunded unless the gift arrives damaged. A damaged gift can be reported within 7 days.", links: [pageLink("/faq", "FAQ")] };
  }
  if (/damaged|kharab|خراب/.test(text)) {
    return { answer: "If the gift arrives damaged, report it within 7 days. Email manihameeral@gmail.com or Instagram @mini.wraps, from 10 AM to 10 PM.", links: contact };
  }
  if (/incomplete|wrong product|نامکمل|غلط پروڈکٹ|galat product/.test(text)) {
    return { answer: "Email manihameeral@gmail.com or Instagram @mini.wraps with the order details, from 10 AM to 10 PM. The shop will look at what was sent.", links: contact };
  }
  if (/how long does a refund|refund mein kitna|refund kitne|ریفنڈ میں کتنا|refund mein kitna waqt/.test(text)) {
    return { answer: "If JazzCash or Sadapay is cancelled within 24 hours, before the gift is made, the full amount is sent back to the same number. The shop does not give a separate number of days for the refund to appear. Cash on delivery has nothing to return.", links: [pageLink("/faq", "FAQ"), pageLink("/orders", "Orders")] };
  }
  if (/anniversary|انیورسری/.test(text)) {
    if (/\b(card|note)\b/i.test(text) || /کارڈ|نوٹ/.test(text)) {
      return { answer: "Open Customize to build a hamper. Pick flowers, chocolates, ribbon, and add-ons, write a message, and attach photos if you want them printed. The price of each choice is on that page.", links: [pageLink("/customize", "Customize")] };
    }
    return { answer: "There is no anniversary category. Birthday gifts, bouquets, and a custom hamper can be used, or WrapWise can suggest one.", links: [pageLink("/shop", "Shop"), pageLink("/ai", "WrapWise")] };
  }
  if (/extra charge|extra charges|اضافی چارج|charges hain/.test(text) && /custom/.test(text)) {
    return { answer: "On Customize, each choice is yours, and the shop sets one selling price within 12 hours. There is no extra fee listed beyond that price.", links: [pageLink("/customize", "Customize")] };
  }
  if (/within my budget|budget ke andar|بجٹ/.test(text)) {
    return { answer: "Open Customize to choose flowers, chocolates, ribbon, wrapping, and add-ons, and to write a message. You can also attach photos. The shop sets one price within 12 hours.", links: [pageLink("/customize", "Customize"), pageLink("/ai", "WrapWise")] };
  }
  if (/human|representative|نمائند|kisi representative|baat kar sakta/.test(text)) {
    return { answer: "This chat cannot transfer you to a person. Email manihameeral@gmail.com or Instagram @mini.wraps, from 10 AM to 10 PM.", links: contact };
  }
  if (/what details|kaun si details|تفصیلات چاہی|details chahiye/.test(text)) {
    return { answer: "Sign in so your own orders can be read. For a person at the shop, share the order number and the email on the account.", links: [pageLink("/login", "Sign in"), pageLink("/orders", "Orders")] };
  }
  if (/shikayat|complaint|شکایت|masla|issue ki|report an issue|issue with my order/.test(text)) {
    return { answer: "Email manihameeral@gmail.com or Instagram @mini.wraps with the order details, from 10 AM to 10 PM. The shop will look at what was sent.", links: contact };
  }
  return null;
}

function siteAnswer(text: string): { answer: string; links: AssistantLink[] } | null {
  if (/\b(password|profile picture|personal details)\b/i.test(text)) {
    return {
      answer: "Open Profile, then Personal details. You can change your profile picture there. If this account has a password, Change password is on that page. A Google account has no password on mini.wraps.",
      links: [pageLink("/profile/details", "Personal details"), pageLink("/change-password", "Change password")],
    };
  }
  if (/\bdark mode|theme\b/i.test(text)) {
    return {
      answer: "Dark mode is on your Profile. It stays in this browser.",
      links: [pageLink("/profile", "Profile")],
    };
  }
  if (/\bwishlist|saved gifts?\b/i.test(text)) {
    return {
      answer: "Tap the heart on a gift to save it. Your saved gifts are on the Wishlist, and also under Profile.",
      links: [pageLink("/wishlist", "Wishlist"), pageLink("/shop", "Shop")],
    };
  }
  if (/\b(cannot log in|can't log in|login nahi|nahi kar pa)\b/i.test(text) || /لاگ اِن نہیں|لاگ ان نہیں/.test(text)) {
    return {
      answer: "Sign in with the same email you used. A Google account has to use Google. If the password will not work, there is no reset email. Contact manihameeral@gmail.com.",
      links: [pageLink("/login", "Sign in"), pageLink("/contact", "Contact")],
    };
  }
  if (/\b(sign in|log in|login|sign up|signup|create an account|register|account kaise|bana sakta)\b/i.test(text) || /اکاؤنٹ کیسے/.test(text)) {
    return {
      answer: "You can browse without an account. Sign in, or create an account, before checkout and before your orders will show.",
      links: [pageLink("/login", "Sign in"), pageLink("/signup", "Create account")],
    };
  }
  if (/\b(wrap the gift|ready for presentation|ready pack)\b/i.test(text) || /پیک کر|دینے کے لیے تیار/.test(text)) {
    return {
      answer: "Yes. The gifts are handmade, and each one is wrapped by hand.",
      links: [pageLink("/", "Home")],
    };
  }
  if (/\b(customi[sz]e|message card|memory box|personal message|handwritten|colour theme|color theme|replace an item|items inside|inspiration)\b/i.test(text) || /کسٹمائز|نوٹ شامل|رنگ|تصویر بھیج|اندر رکھی|چیزیں منتخب/.test(text)) {
    return {
      answer: "Open Customize to build a hamper. Pick flowers, chocolates, ribbon, and add-ons, write a message, and attach photos if you want them printed. The price of each choice is on that page.",
      links: [pageLink("/customize", "Customize")],
    };
  }
  if (/\b(coupon|promo|voucher|discount code)\b/i.test(text) || (/\bcode\b/i.test(text) && /\b(pata|pta|nahi|nai|coupon|discount|checkout)\b/i.test(text))) {
    return {
      answer: couponSentence(),
      links: [pageLink("/checkout", "Checkout")],
    };
  }
  if ((/\b(how do i|how to|how can i|where do i)\b/i.test(text) && /\b(order|buy|purchase|checkout)\b/i.test(text)) || /order kaise|kaise de sakta|kaise doon|place an order|آرڈر کیسے/.test(text)) {
    return {
      answer: "Add a gift to the cart, then open Checkout. Sign in, enter the delivery address and a postal code for that city, and choose JazzCash, Sadapay, or Cash on Delivery.",
      links: [pageLink("/shop", "Shop"), pageLink("/checkout", "Checkout")],
    };
  }
  if (/\b(privacy|terms of service|terms|personal information)\b/i.test(text) || /ذاتی معلومات|محفوظ ہے/.test(text)) {
    return {
      answer: "The terms, privacy policy, and shipping policy are in the FAQ. The full privacy page is there too.",
      links: [pageLink("/faq#terms", "Terms"), pageLink("/privacy", "Privacy"), pageLink("/faq#shipping", "Shipping policy")],
    };
  }
  if (/\b(what is this|what is mini|who are you|about (the )?(shop|site|website)|how (does|do) (this|the) (site|website|shop))\b/i.test(text) || /mini\.wraps kya hai/.test(text) || (/کیا ہے/.test(text) && /mini/i.test(text))) {
    return {
      answer: "mini.wraps is Maniha Meeral's gift shop. You browse gifts, customize a hamper, or ask WrapWise for an idea. Then you check out, and you can follow the order once you are signed in.",
      links: [pageLink("/", "Home"), pageLink("/shop", "Shop"), pageLink("/faq", "FAQ")],
    };
  }
  if (/\b(not adding|kyun nahi ho rahi|add kyun)\b/i.test(text) || /شامل کیوں نہیں/.test(text)) {
    return {
      answer: "Open the gift and tap Add to cart. An out of stock gift will not add. A custom draft adds only after the shop sets the price.",
      links: [pageLink("/shop", "Shop"), pageLink("/cart", "Cart")],
    };
  }
  if (/\b(remove|hata sakta|hatao)\b/i.test(text) && /\b(cart|item|cheez)\b/i.test(text) || /کارٹ سے|ہٹا/.test(text)) {
    return {
      answer: "Open the cart from the bag icon. Use Remove, or bring the quantity down to zero.",
      links: [pageLink("/cart", "Cart")],
    };
  }
  if (/\b(cart|bag)\b/i.test(text) || /کارٹ/.test(text)) {
    return {
      answer: "The bag icon opens your cart. From there you can go to checkout when you are signed in.",
      links: [pageLink("/cart", "Cart")],
    };
  }
  if (/\b(profile|account centre|sign out|log out)\b/i.test(text)) {
    return {
      answer: "Profile is your Account Centre. It has personal details, dark mode, your orders, your wishlist, the FAQ, contact, and sign out.",
      links: [pageLink("/profile", "Profile")],
    };
  }
  return null;
}

function numbersIn(text: string) {
  return text.match(/\d[\d,]*/g) ?? [];
}

function plain(answer: string) {
  return answer
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .replace(/[—–]/g, ", ")
    .trim();
}

function grounded(answer: string, facts: string) {
  return numbersIn(answer).every((value) => facts.includes(value) || facts.includes(value.replace(/,/g, "")));
}

function readModel(text: string): { answer?: string; links?: Array<{ label?: string; to?: string }> } {
  const fenced = text.trim().match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : text;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) return {};
  return JSON.parse(raw.slice(start, end + 1));
}

function generationConfig(model: string) {
  if (model.startsWith("gemini-3.")) {
    return {
      responseMimeType: "application/json",
      thinkingConfig: { thinkingLevel: "MINIMAL" },
    };
  }
  return { temperature: 0.2, responseMimeType: "application/json" };
}

async function askModel(apiKey: string, facts: string, messages: AssistantMessage[], language: ShopLanguage) {
  const conversation = messages
    .map((message) => `${message.role === "assistant" ? "Assistant" : "Customer"}: ${message.text}`)
    .join("\n");
  const prompt = `You are the shop assistant for mini.wraps, a gift boutique in Pakistan.

Answer the latest customer question in 2 to 5 short plain sentences. ${voiceOf(language)} Use only the facts below. Answer questions about any page or feature of this website, and also gifts, shipping, payment, and the signed-in customer's orders. Earlier assistant lines are not facts. If the facts do not contain the answer, say you do not have that and point to the FAQ or Contact. Do not invent a price, a stock count, a discount, a city, a postal code, or an order status. Do not claim that you placed, cancelled, or refunded an order. Do not mention any customer who is not in these facts. Do not use em dashes, markdown, or web links. Name a page in words, and put its path only in links. If the facts answer the question, do not add a suggestion to check the FAQ.

Facts:
${facts}

Conversation:
${conversation}

Return JSON only: {"answer":"...","links":[{"label":"Gift name","to":"/product/id"}]}
Every link path must be copied from the facts. Include links only when the question is about a gift, its price, its stock, a category, or an offer. Those paths are /product/... or /deal/... only. Do not link /shop. For shipping, payment, orders, sign-in, and how the website works, return "links":[].`;

  for (const model of MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: generationConfig(model),
          }),
          signal: AbortSignal.timeout(12000),
        },
      );
      if (!response.ok) continue;
      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
      };
      const text =
        data.candidates?.[0]?.content?.parts
          ?.filter((part) => !part.thought)
          .map((part) => part.text ?? "")
          .join("") ?? "";
      const parsed = readModel(text);
      const answer = typeof parsed.answer === "string" ? plain(parsed.answer) : "";
      if (!answer || answer.length > 900 || /https?:\/\//i.test(answer) || !grounded(answer, facts)) continue;
      const links = Array.isArray(parsed.links)
        ? parsed.links.flatMap((link) => (typeof link?.to === "string" ? [{ label: typeof link.label === "string" ? link.label : "Open", to: link.to }] : []))
        : [];
      return { answer, links };
    } catch {
      continue;
    }
  }
  return null;
}

async function sayIn(apiKey: string, language: ShopLanguage, answer: string, links: AssistantLink[]) {
  if (language === "en" || !apiKey) return null;
  const prompt = `Rewrite this shop reply. ${voiceOf(language)} Do not add facts. Keep every number exactly. Keep each link path unchanged.

${JSON.stringify({ answer, links })}

Return JSON only: {"answer":"...","links":[{"label":"...","to":"..."}]}`;
  for (const model of MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: generationConfig(model),
          }),
          signal: AbortSignal.timeout(12000),
        },
      );
      if (!response.ok) continue;
      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
      };
      const text =
        data.candidates?.[0]?.content?.parts
          ?.filter((part) => !part.thought)
          .map((part) => part.text ?? "")
          .join("") ?? "";
      const parsed = readModel(text);
      const next = typeof parsed.answer === "string" ? plain(parsed.answer) : "";
      if (!next || next.length > 900 || /https?:\/\//i.test(next) || !grounded(next, `${answer} ${links.map((link) => link.label).join(" ")}`)) continue;
      if (language === "ur" && !/[\u0600-\u06FF]/.test(next)) continue;
      if (language === "roman" && (mostlyEnglish(next) || /[\u0600-\u06FF]/.test(next))) continue;
      if (!keepsFacts(next, answer)) continue;
      const nextLinks = Array.isArray(parsed.links)
        ? parsed.links.flatMap((link) => {
            const current = links.find((item) => item.to === link?.to);
            if (!current || typeof link?.to !== "string") return [];
            const label = typeof link.label === "string" && link.label.trim() ? link.label.trim().slice(0, 40) : current.label;
            return [{ label, to: current.to }];
          })
        : links;
      return { answer: next, links: nextLinks.length ? nextLinks : links };
    } catch {
      continue;
    }
  }
  return null;
}

function isNoteRequest(text: string) {
  const write = /\b(write|draft|compose|likh|likho|likhna)\b/i.test(text) || /لکھ/.test(text);
  const note = /\b(note|letter|message|card|line|lines|khat|khatt|paigham|payam|paygham)\b/i.test(text) || /خط|نوٹ|پیغام/.test(text);
  return (write && note) || /\b(write|draft|compose)\b.+\bfor\b/i.test(text) || /\b(note|letter|khat) for\b/i.test(text) || /خط لکھ|نوٹ لکھ|پیغام لکھ/.test(text);
}

function leavesTheNote(text: string) {
  if (isNoteRequest(text)) return false;
  if (/\b(another|longer|shorter|tone|romantic|funny|formal|soft|add|change|include)\b/i.test(text)) return false;
  return /\b(order|shipping|delivery|coupon|payment|pay|price|stock|shop|cart|checkout|wrapwise|track|refund|cancel)\b/i.test(text);
}

function noteThread(messages: AssistantMessage[]) {
  return messages.some((message) => message.role === "user" && isNoteRequest(message.text));
}

function noteQuestion(language: ShopLanguage) {
  if (language === "ur") return "یہ نوٹ کس کے لیے ہے، موقع کیا ہے، اور لہجہ کیسا ہو؟";
  if (language === "roman") return "Yeh note kis ke liye hai, mauqa kya hai, aur lehja kaisa ho?";
  return "Who is this note for, what is the occasion, and what tone should it have?";
}

function useNoteLabel(language: ShopLanguage) {
  if (language === "ur") return "یہ نوٹ استعمال کریں";
  if (language === "roman") return "Yeh note istemal karein";
  return "Use this note";
}

function noteRedirect(language: ShopLanguage) {
  if (language === "ur") return "گفٹ نوٹ پرسنلائزڈ نوٹس میں لکھے جاتے ہیں۔ سائیڈبار کھولیں، نوٹ کا نشان دبائیں، اور بتائیں یہ کس کے لیے ہے۔";
  if (language === "roman") return "Gift notes Personalized notes mein likhe jate hain. Sidebar kholein, note ka icon dabayein, aur batayein yeh kis ke liye hai.";
  return "Gift notes are written in Personalized notes. Open the sidebar, tap the note icon, and tell me who it is for there.";
}

function notesOnly(language: ShopLanguage) {
  if (language === "ur") return "یہ گفتگو صرف گفٹ نوٹ کے لیے ہے۔ دکان کے سوال سائیڈبار سے کسی چیٹ میں پوچھیں۔";
  if (language === "roman") return "Yeh chat sirf gift notes ke liye hai. Dukaan ke sawal sidebar se kisi chat mein poochein.";
  return "This chat is only for gift notes. Ask shop questions from a chat in the sidebar.";
}

async function writeGiftNote(apiKey: string, messages: AssistantMessage[], language: ShopLanguage, force = false) {
  const latest = messages[messages.length - 1]?.text ?? "";
  if (force) {
    if (leavesTheNote(latest) && !isNoteRequest(latest)) return null;
  } else if (!noteThread(messages) || leavesTheNote(latest)) return null;
  if (!apiKey) return { answer: noteQuestion(language), links: [] as AssistantLink[] };

  const conversation = messages
    .map((message) => `${message.role === "assistant" ? "Assistant" : "Customer"}: ${message.text}`)
    .join("\n");
  const prompt = `You write the gift note or letter a customer wants from mini.wraps.

${voiceOf(language)}
Read the conversation. You need who the note is for, the occasion, and the tone.
If any of those three is still missing, ask only for the missing ones in "ask" and leave "note" empty. Do not ask again for something they already said.
When all three are known, leave "ask" empty and write the note in "note".
Follow the length they ask for. A request for one line stays one line. A request for a long letter stays a long letter. If they do not name a length, write the note their details call for. Do not shorten it to fit a card unless they asked for a card or a short note.
Keep every name, memory, and line they asked to include. If they ask for another version, write a new one instead of repeating the previous note.
Do not mention the shop, prices, or shipping. Do not use em dashes, markdown, or web links.

Conversation:
${conversation}

Return JSON only: {"ask":"...","note":"..."}`;

  for (const model of MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.8, responseMimeType: "application/json", maxOutputTokens: 2048 },
          }),
          signal: AbortSignal.timeout(20000),
        },
      );
      if (!response.ok) continue;
      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
      };
      const text =
        data.candidates?.[0]?.content?.parts
          ?.filter((part) => !part.thought)
          .map((part) => part.text ?? "")
          .join("") ?? "";
      const parsed = readModel(text) as { ask?: string; note?: string };
      const ask = typeof parsed.ask === "string" ? parsed.ask.trim() : "";
      const note = typeof parsed.note === "string" ? parsed.note.replace(/\r\n/g, "\n").replace(/[—–]/g, ", ").trim() : "";
      if (note && !/https?:\/\//i.test(note)) {
        return { answer: note.slice(0, 8000), links: [pageLink("/customize?card=1", useNoteLabel(language))], note };
      }
      if (ask && !/https?:\/\//i.test(ask)) return { answer: ask.slice(0, 500), links: [] as AssistantLink[] };
    } catch {
      continue;
    }
  }
  return { answer: noteQuestion(language), links: [] as AssistantLink[] };
}

export async function answerShop(apiKey: string, token: string, input: unknown, requested?: unknown, purpose?: unknown) {
  const messages = cleanMessages(input);
  const latest = messages[messages.length - 1];
  if (!latest || latest.role !== "user") return { error: "Ask a question." as const };

  const user = userForToken(token);
  const language = shopLanguage(requested, latest.text);
  if (!allowed(user?.id ?? "guest")) {
    return {
      answer: speakAnswer(language, "Please wait a moment, then ask again. The FAQ still has shipping, payment, and cancellation.") ?? "Please wait a moment, then ask again. The FAQ still has shipping, payment, and cancellation.",
      links: [pageLink("/faq", "FAQ")],
    };
  }

  const noteChat = purpose === "note";
  if (noteChat) {
    const writtenNote = await writeGiftNote(apiKey, messages, language, true);
    if (writtenNote) return writtenNote;
    return { answer: notesOnly(language), links: [] as AssistantLink[] };
  }
  if (isNoteRequest(latest.text)) return { answer: noteRedirect(language), links: [] as AssistantLink[] };

  const source = isVoiceSwitch(latest.text) && messages.length > 1 ? messages.slice(0, -1) : messages;
  const question = retrievalText(source);
  const products = listProducts();
  const deals = listVisibleDeals();
  const matches = matchProducts(question, products);
  const orders = user ? listOrdersForUser(user.id) : [];
  const counts = CATEGORIES.map((category) => {
    const count = products.filter((product) => product.category === category).length;
    return `${category} ${count}`;
  }).join(", ");
  const postal = postalNotes(question);
  const facts = [
    policyText(),
    `Catalog: ${products.length} gifts. ${counts}.`,
    deals.length
      ? `Offers:\n${deals.map((deal) => `${deal.title} | ${deal.price ?? "price on the offer page"} | ${deal.badge} | /deal/${deal.id}`).join("\n")}`
      : "Offers: none listed.",
    matches.length ? `Matching gifts:\n${matches.map((match) => productLine(match.product)).join("\n")}` : "Matching gifts: none for this question. Do not invent a price.",
    postal.length ? `Postal notes:\n${postal.join("\n")}` : "Postal notes: none for this question. Do not invent a code.",
    couponSentence(),
    user
      ? `Signed in as ${user.name}. Orders of this customer only:\n${orders.length ? orders.slice(0, 8).map(orderSentence).join("\n") : "This customer has no orders."}`
      : "Not signed in. No orders are available. Tell them to sign in before any order status is given.",
  ].join("\n\n");

  const catalog = catalogAnswer(question, products, deals, matches);
  const fallback = catalog ?? localAnswer(question, matches, orders, Boolean(user), deals, products.length);
  const known = !fallback.answer.startsWith("mini.wraps is a gift shop.");
  const topical: AssistantLink[] = [];
  if (/\b(shipping|delivery|deliver)\b/i.test(question) || /ڈیلیوری|شپنگ/.test(question)) topical.push(pageLink("/faq", "Shipping"));
  if (/\b(jazzcash|sadapay|payment|pay|cod)\b/i.test(question) || /cash on delivery|ادائیگی/.test(question)) {
    topical.push(pageLink("/faq", "Payment"));
  }
  const dealIds = new Set(deals.map((deal) => deal.id));
  const localLinks = productLinks(question, matches, safeLinks([...fallback.links, ...topical], products, dealIds));
  if (known && language === "en") return { answer: fallback.answer, links: localLinks };
  if (known) {
    const spoken = speakAnswer(language, fallback.answer);
    if (spoken) return { answer: spoken, links: localLinks };
    const via = apiKey ? await sayIn(apiKey, language, fallback.answer, localLinks) : null;
    if (via) return { answer: via.answer, links: productLinks(question, matches, safeLinks(via.links, products, dealIds)) };
    return { answer: fallback.answer, links: localLinks };
  }
  const written = apiKey ? await askModel(apiKey, facts, source, language) : null;
  const links = safeLinks([...(written?.links ?? []), ...fallback.links, ...topical], products, dealIds);
  let answer = written?.answer ?? fallback.answer;
  const urduMissing = language === "ur" && !/[\u0600-\u06FF]/.test(answer);
  const romanMissing = language === "roman" && (mostlyEnglish(answer) || /[\u0600-\u06FF]/.test(answer));
  const shown = productLinks(question, matches, links);
  if (urduMissing || romanMissing) {
    const localSpoken = speakAnswer(language, fallback.answer);
    if (localSpoken) return { answer: localSpoken, links: localLinks };
    const spoken = await sayIn(apiKey, language, answer, shown);
    if (spoken && keepsFacts(spoken.answer, answer)) {
      return { answer: spoken.answer, links: productLinks(question, matches, safeLinks(spoken.links, products, dealIds)) };
    }
  }
  return { answer, links: shown };
}

