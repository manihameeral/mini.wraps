import { PAYMENT_ACCOUNTS } from "../src/data/paymentAccounts.js";
import { CATEGORIES, FREE_SHIPPING_FROM, SHIPPING, type Category } from "../src/data/products.js";
import { formatRs } from "../src/lib/cn.js";
import { postalNotes } from "../src/lib/postal.js";
import { listOrdersForUser, listProducts, userForToken, type CatalogProduct, type StoredOrder } from "./db.js";
import { listVisibleDeals } from "./offers.js";

const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];
const CANCEL_WINDOW_MS = 24 * 60 * 60 * 1000;
const RECENT = new Map<string, number[]>();

const CATEGORY_WORDS: Array<[Category, string[]]> = [
  ["Gift Boxes", ["gift boxes", "gift box"]],
  ["Baskets", ["baskets", "basket"]],
  ["Bouquets", ["bouquets", "bouquet"]],
  ["Custom Hampers", ["custom hampers", "custom hamper", "hampers", "hamper"]],
  ["Eid", ["eid"]],
  ["Birthday", ["birthday"]],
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

function shopLanguage(value: unknown, question: string): ShopLanguage {
  if (/[\u0600-\u06FF]/.test(question)) return "ur";
  if (value === "ur" || value === "roman") return value;
  return "en";
}

function voiceOf(language: ShopLanguage) {
  if (language === "ur") {
    return "Write the answer and every link label in Urdu script. Use digits 0-9, not Urdu numerals. Keep gift names in their shop spelling.";
  }
  if (language === "roman") {
    return "Write the answer and every link label in Roman Urdu, Urdu words in Latin letters. Do not use Urdu script. Use digits 0-9. Keep gift names in their shop spelling.";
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
    const text = typeof record.text === "string" ? record.text.trim().slice(0, 500) : "";
    if (!text) continue;
    messages.push({ role: record.role === "assistant" ? "assistant" : "user", text });
  }
  return messages.slice(-8);
}

function allowed(recentKey: string) {
  const now = Date.now();
  const hits = (RECENT.get(recentKey) ?? []).filter((time) => now - time < 10 * 60 * 1000);
  if (hits.length >= 20) {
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
  const followUp = /^(and|what about|how about|the|that|it|this|cheaper|those|them)\b/i.test(current.trim());
  if (previous && followUp) return `${previous}. ${current}`;
  return current;
}

function categoryOf(question: string) {
  const text = question.toLowerCase();
  for (const [category, words] of CATEGORY_WORDS) {
    if (!words.some((word) => text.includes(word))) continue;
    const extra = wordsOf(question).some(
      (word) => !/^\d+$/.test(word) && !INTENT.has(word) && !words.some((label) => label.includes(word)),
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
    .filter((match) => match.score > 0)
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
    "WrapWise is /ai, a quiz about the recipient, gender, age, region and location, occasion, personality, interest, and budget. Budgets are Rs 1000, Rs 2000, Rs 3000, or Rs 5000+. It retrieves matching gifts from the shop catalog, then writes the suggestion from those gifts. The guide is /ai-guide. An idea can be opened or added to the cart.",
    "Ask mini.wraps is this chat. It answers how the website works, gifts and prices, shop rules, and the signed-in customer's own orders.",
  ].join("\n");
}

function pageLink(to: string, label: string): AssistantLink {
  return { label, to };
}

function aboutProducts(question: string, matches: Match[]) {
  if (/\b(how do i|how to|how can i|where do i|where is my|sign in|log in|login|sign up|signup|password|wishlist|dark mode|coupon|shipping|delivery|deliver|payment|pay|jazzcash|sadapay|cod|refund|cancel|track|tracking|postal|postcode|post code|zip|contact|email|instagram|wrapwise|privacy|terms|profile|account)\b/i.test(question)) {
    return false;
  }
  if (matches.length > 0) return true;
  if (categoryOf(question)) return true;
  if (budgetOf(question) != null) return true;
  return /\b(price|prices|stock|cheapest|lowest|deal|deals|offer|offers|catalog|categories|category)\b/i.test(question);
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

function keepsFacts(answer: string, source: string, links: AssistantLink[]) {
  const fold = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "");
  const folded = fold(answer);
  return grounded(answer, source) && links.every((link) => folded.includes(fold(link.label)));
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

function localAnswer(question: string, matches: Match[], orders: ReturnType<typeof listOrdersForUser>, signedIn: boolean, deals: ReturnType<typeof listVisibleDeals>) {
  const text = question.toLowerCase();
  const postal = postalNotes(question);
  const asksPostal = /\b(postal|postcode|post code|zip)\b/i.test(question);
  if ((asksPostal || postal.length > 0) && (asksPostal || /\b[1-9]\d{4}\b/.test(question))) {
    const answer = postal.length
      ? `${postal.join(" ")} Checkout checks the code against the city before the order is confirmed.`
      : "Checkout confirms the order only when the postal code belongs to that city on the Pakistan Post list.";
    return { answer, links: [pageLink("/checkout", "Checkout")] };
  }

  const asksOrder = /\b(my order|orders|track|tracking|cancel|refund|delivered|status)\b/i.test(text) || /\bwhere is my order\b/i.test(text);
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

  if (/\b(shipping|delivery|deliver)\b/i.test(text)) {
    return {
      answer: `Shipping is ${formatRs(SHIPPING)}. It is free from ${formatRs(FREE_SHIPPING_FROM)}. Standard delivery is estimated at 4 to 5 business days.`,
      links: [pageLink("/faq", "FAQ"), pageLink("/cart", "Cart")],
    };
  }

  if (/\b(jazzcash|sadapay|payment|pay|cod)\b/i.test(text) || /cash on delivery/i.test(text)) {
    return {
      answer: `You can pay by JazzCash, Sadapay, or Cash on Delivery. JazzCash and Sadapay go to ${holder.holder}, ${holder.number}. Cash on Delivery needs a 50 percent advance before dispatch.`,
      links: [pageLink("/faq", "FAQ"), pageLink("/checkout", "Checkout")],
    };
  }

  if (/\bwrapwise\b/i.test(text)) {
    return {
      answer: "WrapWise is the five-question gift quiz. It invents gift ideas. This chat looks up the shop and your own orders.",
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

  if (/\b(sell|catalog|categories|category)\b/i.test(text) || /what do you have/i.test(text)) {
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

  if (/\b(deal|offer)\b/i.test(text) && deals.length > 0) {
    return {
      answer: deals.slice(0, 3).map((deal) => `${deal.title}${deal.price ? `, ${deal.price}` : ""}.`).join(" "),
      links: deals.slice(0, 3).map((deal) => pageLink(`/deal/${deal.id}`, deal.title)),
    };
  }

  return {
    answer: "mini.wraps is a gift shop. Browse the shop, customize a hamper, or use WrapWise for an idea. Sign in to check out and to see your orders. Ask me how any page works, or ask for a gift, shipping, or your own order.",
    links: [pageLink("/shop", "Shop"), pageLink("/faq", "FAQ")],
  };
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
  if (/\b(sign in|log in|login|sign up|signup|create an account|register)\b/i.test(text)) {
    return {
      answer: "You can browse without an account. Sign in, or create an account, before checkout and before your orders will show.",
      links: [pageLink("/login", "Sign in"), pageLink("/signup", "Create account")],
    };
  }
  if (/\b(customi[sz]e|message card|memory box|personal message)\b/i.test(text)) {
    return {
      answer: "Open Customize to build a hamper. Pick flowers, chocolates, ribbon, and add-ons, write a message, and attach photos if you want them printed. The price of each choice is on that page.",
      links: [pageLink("/customize", "Customize")],
    };
  }
  if (/\bcoupon\b/i.test(text)) {
    return {
      answer: "Enter the coupon code at checkout. The shop checks it there. A code that is not listed is not applied.",
      links: [pageLink("/checkout", "Checkout")],
    };
  }
  if (/\b(how do i|how to|how can i|where do i)\b/i.test(text) && /\b(order|buy|purchase|checkout)\b/i.test(text)) {
    return {
      answer: "Add a gift to the cart, then open Checkout. Sign in, enter the delivery address and a postal code for that city, and choose JazzCash, Sadapay, or Cash on Delivery.",
      links: [pageLink("/shop", "Shop"), pageLink("/checkout", "Checkout")],
    };
  }
  if (/\b(privacy|terms of service|terms)\b/i.test(text)) {
    return {
      answer: "The terms, privacy policy, and shipping policy are in the FAQ. The full privacy page is there too.",
      links: [pageLink("/faq#terms", "Terms"), pageLink("/privacy", "Privacy"), pageLink("/faq#shipping", "Shipping policy")],
    };
  }
  if (/\b(what is this|who are you|about (the )?(shop|site|website)|how (does|do) (this|the) (site|website|shop))\b/i.test(text)) {
    return {
      answer: "mini.wraps is Maniha Meeral's gift shop. You browse gifts, customize a hamper, or ask WrapWise for an idea. Then you check out, and you can follow the order once you are signed in.",
      links: [pageLink("/", "Home"), pageLink("/shop", "Shop"), pageLink("/faq", "FAQ")],
    };
  }
  if (/\b(cart|bag)\b/i.test(text)) {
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
            generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
          }),
          signal: AbortSignal.timeout(12000),
        },
      );
      if (!response.ok) continue;
      const data = (await response.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
      const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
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
            generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
          }),
          signal: AbortSignal.timeout(12000),
        },
      );
      if (!response.ok) continue;
      const data = (await response.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
      const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
      const parsed = readModel(text);
      const next = typeof parsed.answer === "string" ? plain(parsed.answer) : "";
      if (!next || next.length > 900 || /https?:\/\//i.test(next) || !grounded(next, `${answer} ${links.map((link) => link.label).join(" ")}`)) continue;
      if (language === "ur" && !/[\u0600-\u06FF]/.test(next)) continue;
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

export async function answerShop(apiKey: string, token: string, input: unknown, requested?: unknown) {
  const messages = cleanMessages(input);
  const latest = messages[messages.length - 1];
  if (!latest || latest.role !== "user") return { error: "Ask a question." as const };

  const user = userForToken(token);
  const language = shopLanguage(requested, latest.text);
  if (!allowed(user?.id ?? "guest")) {
    return {
      answer: "Please wait a moment, then ask again. The FAQ still has shipping, payment, and cancellation.",
      links: [pageLink("/faq", "FAQ")],
    };
  }

  const question = retrievalText(messages);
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
    user
      ? `Signed in as ${user.name}. Orders of this customer only:\n${orders.length ? orders.slice(0, 8).map(orderSentence).join("\n") : "This customer has no orders."}`
      : "Not signed in. No orders are available. Tell them to sign in before any order status is given.",
  ].join("\n\n");

  const catalog = catalogAnswer(question, products, deals, matches);
  if (catalog) {
    let answer = catalog.answer;
    if (language !== "en") {
      const spoken = await sayIn(apiKey, language, answer, catalog.links);
      if (spoken && keepsFacts(spoken.answer, answer, catalog.links)) answer = spoken.answer;
    }
    return { answer, links: catalog.links };
  }

  const fallback = localAnswer(question, matches, orders, Boolean(user), deals);
  const known = !fallback.answer.startsWith("mini.wraps is a gift shop.");
  const topical: AssistantLink[] = [];
  if (/\b(shipping|delivery|deliver)\b/i.test(question)) topical.push(pageLink("/faq", "Shipping"));
  if (/\b(jazzcash|sadapay|payment|pay|cod)\b/i.test(question) || /cash on delivery/i.test(question)) {
    topical.push(pageLink("/faq", "Payment"));
  }
  const dealIds = new Set(deals.map((deal) => deal.id));
  const written = !known && apiKey ? await askModel(apiKey, facts, messages, language) : null;
  const links = safeLinks([...(written?.links ?? []), ...fallback.links, ...topical], products, dealIds);
  let answer = known ? fallback.answer : (written?.answer ?? fallback.answer);
  const urduMissing = language === "ur" && !/[\u0600-\u06FF]/.test(answer);
  const soundsEnglish = /\b(the|is|are|your|you)\b/i.test(answer) && !/\b(hai|hain|aap|kaise|kahan|mein)\b/i.test(answer);
  const romanMissing = language === "roman" && soundsEnglish;
  const shown = productLinks(question, matches, links);
  if (urduMissing || romanMissing) {
    const spoken = await sayIn(apiKey, language, answer, shown);
    if (spoken && (!known || keepsFacts(spoken.answer, answer, shown))) {
      return { answer: spoken.answer, links: productLinks(question, matches, safeLinks(spoken.links, products, dealIds)) };
    }
  }
  return { answer, links: shown };
}

