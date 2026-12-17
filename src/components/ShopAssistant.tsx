import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { hereNow } from "../lib/returnTo";
import { ChevronRight, Languages, MessageSquare, Mic, PanelLeft, Search, Send, SquarePen, StickyNote, Trash2, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { shopFetch } from "../lib/shopApi";
import { cn } from "../lib/cn";

type Link = { label: string; to: string };
type ChatMessage = { role: "user" | "assistant"; text: string; links?: Link[]; note?: string; at?: string };
type ChatThread = { id: string; messages: ChatMessage[]; updatedAt: string; kind?: "note" };
type Pane = "chat" | "chats" | "search";
type Space = "ask" | "note";

const NOTE_THREAD = "notes";
type Language = "en" | "ur" | "roman";

const LANG_KEY = "mini.wraps.chatLang";
const THREAD_KEY = "mini.wraps.assistantReturn";
const HISTORY_LIMIT = 500;

function historyKey(userId: string) {
  return `mini.wraps.chatHistory.${userId}`;
}

function chatsKey(userId: string) {
  return `mini.wraps.chats.${userId}`;
}

function readStored(raw: string | null): ChatMessage[] {
  try {
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const record = item as { role?: unknown; text?: unknown; links?: unknown; note?: unknown; at?: unknown };
      const text = typeof record.text === "string" ? record.text : "";
      if (!text) return [];
      const links = Array.isArray(record.links)
        ? record.links.flatMap((link) => {
            if (!link || typeof link !== "object") return [];
            const row = link as { label?: unknown; to?: unknown };
            if (typeof row.label !== "string" || typeof row.to !== "string") return [];
            if (!row.to.startsWith("/product/") && !row.to.startsWith("/deal/") && !row.to.startsWith("/customize")) return [];
            return [{ label: row.label, to: row.to }];
          })
        : undefined;
      const at = typeof record.at === "string" ? record.at : undefined;
      const note = typeof record.note === "string" && record.note.trim() ? record.note : undefined;
      return [{ role: record.role === "assistant" ? "assistant" as const : "user" as const, text, links, note, at }];
    }).slice(-HISTORY_LIMIT);
  } catch {
    return [];
  }
}

function readHistory(key: string): ChatMessage[] {
  return readStored(localStorage.getItem(key));
}

function askedForNote(text: string) {
  const write = /\b(write|draft|compose|likh|likho|likh do|likh dein)\b/i.test(text);
  const note = /\b(note|letter|message|card|lines?|khat|khatt|paigham|payam)\b/i.test(text) || /خط|نوٹ|پیغام/.test(text);
  return (write && note) || /\b(write|draft|compose)\b.+\bfor\b/i.test(text) || /خط لکھ|نوٹ لکھ|پیغام لکھ/.test(text);
}

function newChatId() {
  return `chat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function readThreads(raw: string | null): ChatThread[] {
  try {
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const record = item as { id?: unknown; messages?: unknown; updatedAt?: unknown; kind?: unknown };
      if (typeof record.id !== "string") return [];
      const messages = readStored(JSON.stringify(record.messages ?? []));
      const updatedAt = typeof record.updatedAt === "string" ? record.updatedAt : new Date().toISOString();
      const kind = record.kind === "note" || record.id === NOTE_THREAD ? "note" as const : undefined;
      return [{ id: record.id, messages, updatedAt, kind }];
    });
  } catch {
    return [];
  }
}

function persistThreads(userId: string, threads: ChatThread[]) {
  const kept = threads.filter((thread) => thread.messages.length > 0);
  localStorage.setItem(chatsKey(userId), JSON.stringify(kept));
}

function pullNotes(threads: ChatThread[]): ChatThread[] {
  const pulled: ChatMessage[] = [];
  const questions: ChatThread[] = [];
  for (const thread of threads) {
    if (thread.kind === "note") {
      pulled.push(...thread.messages);
      continue;
    }
    const kept: ChatMessage[] = [];
    for (let index = 0; index < thread.messages.length; index += 1) {
      const message = thread.messages[index];
      const reply = thread.messages[index + 1];
      if (message.role === "user" && askedForNote(message.text) && reply?.role === "assistant") {
        const text = (reply.note || reply.text).trim();
        pulled.push(message, { ...reply, note: text.length >= 40 ? text : reply.note });
        index += 1;
        continue;
      }
      kept.push(message);
    }
    if (kept.length) questions.push({ ...thread, kind: undefined, messages: kept });
  }
  const sorted = questions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  if (!pulled.length) return sorted;
  const updatedAt = [...pulled].reverse().find((message) => message.at)?.at ?? new Date().toISOString();
  return [...sorted, { id: NOTE_THREAD, kind: "note", messages: pulled, updatedAt }];
}

function loadThreads(userId: string): ChatThread[] {
  const saved = pullNotes(readThreads(localStorage.getItem(chatsKey(userId))));
  if (saved.length) return saved;
  const legacy = readHistory(historyKey(userId));
  if (!legacy.length) return [];
  const updatedAt = [...legacy].reverse().find((message) => message.at)?.at ?? new Date().toISOString();
  return pullNotes([{ id: `chat-${userId}`, messages: legacy, updatedAt }]);
}

function dayKey(at?: string) {
  if (!at) return "";
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

function dayTitle(at: string | undefined, copy: { today: string; yesterday: string; earlier: string }, language: Language) {
  const key = dayKey(at);
  if (!key) return copy.earlier;
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const today = new Date();
  const start = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const diff = Math.round((start(today) - start(date)) / 86_400_000);
  if (diff === 0) return copy.today;
  if (diff === 1) return copy.yesterday;
  return date.toLocaleDateString(language === "ur" ? "ur-PK" : "en-PK", { day: "numeric", month: "short", year: "numeric" });
}

const COPY: Record<
  Language,
  {
    ask: string;
    title: string;
    welcome: string;
    headline: string;
    line: string;
    starters: string[];
    placeholder: string;
    waiting: string;
    error: string;
    close: string;
    send: string;
    speak: string;
    stop: string;
    listening: string;
    today: string;
    yesterday: string;
    earlier: string;
    micDenied: string;
    micUnsupported: string;
    micQuiet: string;
    micFailed: string;
    chats: string;
    openSidebar: string;
    closeSidebar: string;
    newChat: string;
    searchChats: string;
    recentChats: string;
    notes: string;
    searchPlaceholder: string;
    noChats: string;
    noNotes: string;
    noMatches: string;
    useNote: string;
    clearHistory: string;
    languages: string;
    clearNotes: string;
    noteHeadline: string;
    noteLine: string;
    notePlaceholder: string;
    noteStarters: string[];
  }
> = {
  en: {
    ask: "Ask",
    title: "Ask mini.wraps",
    welcome: "Welcome",
    headline: "Looking for a gift?",
    line: "Ask about anything.",
    starters: ["How do I order?", "Where is my order?", "Shipping charges?"],
    placeholder: "Ask anything…",
    waiting: "Looking that up…",
    error: "The assistant could not answer just now. The FAQ still has shipping, payment, and cancellation.",
    close: "Close assistant",
    send: "Send",
    speak: "Speak",
    stop: "Stop listening",
    listening: "Listening…",
    today: "Today",
    yesterday: "Yesterday",
    earlier: "Earlier",
    micDenied: "Allow the microphone, then try again.",
    micUnsupported: "Voice input is not available in this browser.",
    micQuiet: "No speech heard. Try again.",
    micFailed: "The microphone did not catch that. Try again.",
    chats: "Chats",
    openSidebar: "Open sidebar",
    closeSidebar: "Close sidebar",
    newChat: "New chat",
    searchChats: "Search chats",
    recentChats: "Recent chats",
    notes: "Personalized notes",
    searchPlaceholder: "Search chats…",
    noChats: "No questions yet.",
    noNotes: "Gift notes from the assistant show up here.",
    noMatches: "No chats match that search.",
    useNote: "Use this note",
    clearHistory: "Clear history",
    languages: "Languages",
    clearNotes: "Clear notes",
    noteHeadline: "Write a gift note",
    noteLine: "Say who it is for, the occasion, and how it should sound.",
    notePlaceholder: "Who is this note for?",
    noteStarters: ["Birthday note", "Thank-you card", "A short card line"],
  },
  ur: {
    ask: "پوچھیں",
    title: "mini.wraps سے پوچھیں",
    welcome: "خوش آمدید",
    headline: "کوئی تحفہ چاہیے؟",
    line: "کچھ بھی پوچھیں۔",
    starters: ["آرڈر کیسے دوں؟", "میرا آرڈر کہاں ہے؟", "شپنگ کتنی ہے؟"],
    placeholder: "کچھ بھی پوچھیں…",
    waiting: "دیکھ رہے ہیں…",
    error: "ابھی جواب نہیں بن سکا۔ سوالات والے صفحے پر شپنگ، ادائیگی، اور منسوخی لکھی ہے۔",
    close: "بند کریں",
    send: "بھیجیں",
    speak: "بولیں",
    stop: "رکیں",
    listening: "سن رہے ہیں…",
    today: "آج",
    yesterday: "کل",
    earlier: "پہلے",
    micDenied: "مائیکروفون کی اجازت دیں، پھر دوبارہ بولیں۔",
    micUnsupported: "اس براؤزر میں آواز سے پوچھنا موجود نہیں۔",
    micQuiet: "آواز نہیں آئی۔ دوبارہ بولیں۔",
    micFailed: "آواز صاف نہیں آئی۔ دوبارہ بولیں۔",
    chats: "گفتگو",
    openSidebar: "سائیڈبار کھولیں",
    closeSidebar: "سائیڈبار بند کریں",
    newChat: "نئی گفتگو",
    searchChats: "گفتگو تلاش",
    recentChats: "حالیہ گفتگو",
    notes: "پرسنلائزڈ نوٹس",
    searchPlaceholder: "گفتگو تلاش کریں…",
    noChats: "ابھی کوئی سوال نہیں۔",
    noNotes: "اسسٹنٹ کے لکھے گفٹ نوٹ یہاں آئیں گے۔",
    noMatches: "اس تلاش سے کوئی گفتگو نہیں ملی۔",
    useNote: "یہ نوٹ استعمال کریں",
    clearHistory: "تاریخ صاف کریں",
    languages: "زبانیں",
    clearNotes: "نوٹ صاف کریں",
    noteHeadline: "گفٹ نوٹ لکھیں",
    noteLine: "بتائیں یہ کس کے لیے ہے، موقع کیا ہے، اور لہجہ کیسا ہو۔",
    notePlaceholder: "یہ نوٹ کس کے لیے ہے؟",
    noteStarters: ["سالگرہ کا نوٹ", "شکریے کا کارڈ", "ایک چھوٹی سطر"],
  },
  roman: {
    ask: "Poochain",
    title: "mini.wraps se poochain",
    welcome: "Khush amdeed",
    headline: "Koi gift chahiye?",
    line: "Kuch bhi poochein.",
    starters: ["Order kaise doon?", "Mera order kahan hai?", "Shipping kitni hai?"],
    placeholder: "Kuch bhi poochein…",
    waiting: "Dekh rahe hain…",
    error: "Abhi jawab nahi ban saka. FAQ par shipping, payment, aur cancellation likhi hai.",
    close: "Band karein",
    send: "Bhejein",
    speak: "Bolein",
    stop: "Rokein",
    listening: "Sun rahe hain…",
    today: "Aaj",
    yesterday: "Kal",
    earlier: "Pehle",
    micDenied: "Microphone ki ijazat dein, phir dobara bolein.",
    micUnsupported: "Is browser mein awaz se poochna maujood nahi.",
    micQuiet: "Awaz nahi aai. Dobara bolein.",
    micFailed: "Awaz saaf nahi aai. Dobara bolein.",
    chats: "Chats",
    openSidebar: "Sidebar kholein",
    closeSidebar: "Sidebar band karein",
    newChat: "Nayi chat",
    searchChats: "Chat dhoondein",
    recentChats: "Recent chats",
    notes: "Personalized notes",
    searchPlaceholder: "Chat dhoondein…",
    noChats: "Abhi koi sawal nahi.",
    noNotes: "Assistant ke likhe gift notes yahan aayenge.",
    noMatches: "Is search se koi chat nahi mili.",
    useNote: "Yeh note istemal karein",
    clearHistory: "History saaf karein",
    languages: "Languages",
    clearNotes: "Notes saaf karein",
    noteHeadline: "Gift note likhein",
    noteLine: "Batayein yeh kis ke liye hai, mauqa kya hai, aur lehja kaisa ho.",
    notePlaceholder: "Yeh note kis ke liye hai?",
    noteStarters: ["Birthday note", "Shukriye ka card", "Ek chhoti line"],
  },
};

const PAGE_NAMES: Record<Exclude<Language, "en">, Record<string, string>> = {
  ur: {
    "/": "ہوم",
    "/shop": "شاپ",
    "/customize": "کسٹمائز",
    "/cart": "کارٹ",
    "/checkout": "چیک آؤٹ",
    "/orders": "آرڈر",
    "/faq": "سوالات",
    "/contact": "رابطہ",
    "/ai": "ریپ وائز",
    "/ai-guide": "رہنما",
    "/privacy": "پرائیویسی",
    "/wishlist": "پسندیدہ",
    "/login": "سائن ان",
    "/signup": "اکاؤنٹ",
    "/profile": "پروفائل",
    "/profile/details": "ذاتی تفصیل",
    "/change-password": "پاس ورڈ",
    "/faq#terms": "شرائط",
    "/faq#privacy": "پرائیویسی",
    "/faq#shipping": "شپنگ",
  },
  roman: {
    "/": "Home",
    "/shop": "Shop",
    "/customize": "Customize",
    "/cart": "Cart",
    "/checkout": "Checkout",
    "/orders": "Orders",
    "/faq": "Sawalat",
    "/contact": "Rabta",
    "/ai": "WrapWise",
    "/ai-guide": "Guide",
    "/privacy": "Privacy",
    "/wishlist": "Wishlist",
    "/login": "Sign in",
    "/signup": "Account",
    "/profile": "Profile",
    "/profile/details": "Details",
    "/change-password": "Password",
    "/faq#terms": "Sharaait",
    "/faq#privacy": "Privacy",
    "/faq#shipping": "Shipping",
  },
};

const LANGUAGES: Array<{ id: Language; label: string }> = [
  { id: "en", label: "English" },
  { id: "ur", label: "اردو" },
  { id: "roman", label: "Roman" },
];

const SPEECH_LANG: Record<Language, string> = {
  en: "en-US",
  ur: "ur-PK",
  roman: "en-IN",
};

const URDU_ROMAN: Record<string, string> = {
  "آ": "aa",
  "ا": "a",
  "ب": "b",
  "پ": "p",
  "ت": "t",
  "ٹ": "t",
  "ث": "s",
  "ج": "j",
  "چ": "ch",
  "ح": "h",
  "خ": "kh",
  "د": "d",
  "ڈ": "d",
  "ذ": "z",
  "ر": "r",
  "ڑ": "r",
  "ز": "z",
  "ژ": "zh",
  "س": "s",
  "ش": "sh",
  "ص": "s",
  "ض": "z",
  "ط": "t",
  "ظ": "z",
  "ع": "a",
  "غ": "gh",
  "ف": "f",
  "ق": "q",
  "ک": "k",
  "گ": "g",
  "ل": "l",
  "م": "m",
  "ن": "n",
  "ں": "n",
  "و": "o",
  "ہ": "h",
  "ھ": "h",
  "ء": "",
  "ی": "i",
  "ے": "e",
  "ئ": "y",
  "ؤ": "o",
  "َ": "a",
  "ِ": "i",
  "ُ": "u",
  "ً": "an",
  "ّ": "",
  "ْ": "",
  "ٰ": "a",
  "۔": ".",
  "،": ",",
};

type SpeechResult = { readonly isFinal: boolean; readonly 0?: { transcript: string } };

type ShopSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: { results: ArrayLike<SpeechResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function speechCtor(): (new () => ShopSpeechRecognition) | null {
  const host = window as Window & {
    SpeechRecognition?: new () => ShopSpeechRecognition;
    webkitSpeechRecognition?: new () => ShopSpeechRecognition;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null;
}

const ROMAN_WORDS: Record<string, string> = {
  شپنگ: "shipping",
  کتنی: "kitni",
  کتنے: "kitne",
  ہے: "hai",
  ہیں: "hain",
  کیا: "kya",
  کہاں: "kahan",
  کیسے: "kaise",
  آرڈر: "order",
  میرا: "mera",
  میری: "meri",
  روپے: "rupees",
  مفت: "muft",
  گفٹ: "gift",
  تحفہ: "tohfa",
};

function romanize(text: string): string {
  if (!/[\u0600-\u06FF]/.test(text)) return text;
  const words = text.trim().split(/\s+/).map((part) => {
    const marks = part.match(/[۔،؟?!.]+$/)?.[0] ?? "";
    const word = marks ? part.slice(0, -marks.length) : part;
    if (ROMAN_WORDS[word]) return `${ROMAN_WORDS[word]}${marks}`;
    let out = "";
    for (const char of word) out += URDU_ROMAN[char] ?? char;
    return `${out}${marks}`;
  });
  return words.join(" ").replace(/\s+/g, " ").trim();
}

function heardText(results: ArrayLike<SpeechResult>, language: Language): string {
  let said = "";
  for (let index = 0; index < results.length; index += 1) {
    said += results[index]?.[0]?.transcript ?? "";
  }
  said = said.replace(/\s+/g, " ").trim();
  return language === "roman" ? romanize(said) : said;
}

function savedLanguage(): Language {
  const stored = localStorage.getItem(LANG_KEY);
  if (stored === "ur" || stored === "roman") return stored;
  return "en";
}

export function ShopAssistant() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<Language>(savedLanguage);
  const [draft, setDraft] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [languagesOpen, setLanguagesOpen] = useState(false);
  const [micNote, setMicNote] = useState<"" | "denied" | "unsupported" | "quiet" | "failed">("");
  const historyId = user?.id ?? "guest";
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeId, setActiveId] = useState("");
  const [pane, setPane] = useState<Pane>("chat");
  const [space, setSpace] = useState<Space>("ask");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [query, setQuery] = useState("");
  const skipHistorySave = useRef(true);
  const returnedThread = useRef<ChatMessage[] | null>(null);
  const holdThread = useRef(false);
  const scroller = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<ShopSpeechRecognition | null>(null);
  const languageMenu = useRef<HTMLDivElement>(null);
  const spokenPrefix = useRef("");
  const copy = COPY[language];
  const urdu = language === "ur";
  const name = user?.name?.trim() ?? "";
  const initial = (name[0] || "M").toUpperCase();

  useEffect(() => {
    localStorage.setItem(LANG_KEY, language);
  }, [language]);

  useEffect(() => {
    const returned = readStored(sessionStorage.getItem(THREAD_KEY));
    if (!returned.length) return;
    returnedThread.current = returned;
    holdThread.current = true;
    skipHistorySave.current = true;
    setMessages(returned);
    setOpen(true);
    const clearSaved = window.setTimeout(() => sessionStorage.removeItem(THREAD_KEY), 0);
    return () => window.clearTimeout(clearSaved);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    const returned = returnedThread.current;
    returnedThread.current = null;
    holdThread.current = false;
    skipHistorySave.current = true;
    let own = loadThreads(historyId);
    if (!own.length && historyId !== "guest") {
      const guest = loadThreads("guest");
      if (guest.length) own = guest;
    }
    if (returned?.length) {
      const same = own.find((thread) => thread.kind !== "note" && JSON.stringify(thread.messages) === JSON.stringify(returned));
      const id = same?.id ?? newChatId();
      own = same ? own : [{ id, messages: returned, updatedAt: new Date().toISOString() }, ...own];
      setThreads(own);
      setSpace("ask");
      setActiveId(id);
      setMessages(returned);
      persistThreads(historyId, own);
      return;
    }
    const ask = own.find((thread) => thread.kind !== "note");
    if (!ask) {
      const id = newChatId();
      own = [{ id, messages: [], updatedAt: new Date().toISOString() }, ...own];
    }
    const opening = own.find((thread) => thread.kind !== "note") ?? own[0];
    setThreads(own);
    setSpace(opening.kind === "note" ? "note" : "ask");
    setActiveId(opening.id);
    setMessages(opening.messages);
    persistThreads(historyId, own);
  }, [historyId, authLoading]);

  useEffect(() => {
    if (authLoading || !activeId) return;
    if (skipHistorySave.current) {
      skipHistorySave.current = false;
      return;
    }
    setThreads((current) => {
      const now = new Date().toISOString();
      const next = current.some((thread) => thread.id === activeId)
        ? current.map((thread) => (thread.id === activeId ? { ...thread, messages: messages.slice(-HISTORY_LIMIT), updatedAt: now } : thread))
        : [{ id: activeId, kind: activeId === NOTE_THREAD ? "note" as const : undefined, messages: messages.slice(-HISTORY_LIMIT), updatedAt: now }, ...current];
      persistThreads(historyId, next);
      return next;
    });
  }, [messages, activeId, historyId, authLoading]);

  useEffect(() => {
    if (!open) return;
    field.current?.focus();
  }, [open, language]);

  useEffect(() => {
    if (!open) return;
    const body = document.body;
    const html = document.documentElement;
    const scrollY = window.scrollY;
    const previous = {
      bodyOverflow: body.style.overflow,
      htmlOverflow: html.style.overflow,
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
    };
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    return () => {
      body.style.overflow = previous.bodyOverflow;
      html.style.overflow = previous.htmlOverflow;
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.left = previous.left;
      body.style.right = previous.right;
      body.style.width = previous.width;
      window.scrollTo(0, scrollY);
    };
  }, [open]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [messages, waiting, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (languagesOpen) {
        setLanguagesOpen(false);
        return;
      }
      setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, languagesOpen]);

  const releaseMic = () => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    setHearing(false);
    try {
      recognition?.abort();
    } catch {
      /* already stopped */
    }
  };

  useEffect(() => {
    if (open) return;
    releaseMic();
    setMicNote("");
    setLanguagesOpen(false);
  }, [open]);

  useEffect(() => {
    if (!languagesOpen) return;
    const onPointer = (event: PointerEvent) => {
      if (languageMenu.current?.contains(event.target as Node)) return;
      setLanguagesOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [languagesOpen]);

  useEffect(() => {
    releaseMic();
  }, [language]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const stopMic = () => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    setHearing(false);
    try {
      recognition?.stop();
    } catch {
      /* already stopped */
    }
  };

  const startMic = () => {
    setMicNote("");
    const Ctor = speechCtor();
    if (!Ctor) {
      setMicNote("unsupported");
      return;
    }
    releaseMic();
    const recognition = new Ctor();
    recognition.lang = SPEECH_LANG[language];
    recognition.interimResults = true;
    recognition.continuous = false;
    spokenPrefix.current = draft.trim();
    recognition.onresult = (event) => {
      const said = heardText(event.results, language);
      const prior = spokenPrefix.current;
      setDraft((prior ? `${prior} ${said}` : said).slice(0, 500));
    };
    recognition.onerror = (event) => {
      if (recognitionRef.current !== recognition || event.error === "aborted") return;
      if (event.error === "no-speech") {
        setMicNote("quiet");
        return;
      }
      if (event.error === "not-allowed" || event.error === "service-not-allowed") setMicNote("denied");
      else setMicNote("failed");
      recognitionRef.current = null;
      setHearing(false);
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      setHearing(false);
      field.current?.focus();
    };
    recognitionRef.current = recognition;
    setHearing(true);
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setHearing(false);
      setMicNote("failed");
    }
  };

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || waiting) return;
    releaseMic();
    const history = [...messages, { role: "user" as const, text: question, at: new Date().toISOString() }];
    setMessages(history);
    setDraft("");
    setWaiting(true);
    const result = await shopFetch("ask", {
      language,
      purpose: space === "note" ? "note" : "ask",
      messages: history.map((message) => ({ role: message.role, text: message.text })),
    });
    const answer = result?.ok && typeof result.data.answer === "string" ? result.data.answer : "";
    const note = result?.ok && typeof result.data.note === "string" ? result.data.note : "";
    const links = Array.isArray(result?.data.links)
      ? result.data.links.flatMap((link) => {
          if (!link || typeof link !== "object") return [];
          const record = link as { label?: unknown; to?: unknown };
          if (typeof record.to !== "string" || typeof record.label !== "string") return [];
          return [{ label: record.label, to: record.to }];
        })
      : [];
    setMessages((current) => [
      ...current,
      {
        role: "assistant",
        text: answer || copy.error,
        links: answer ? links : [{ label: "FAQ", to: "/faq" }],
        note: answer && note ? note : undefined,
        at: new Date().toISOString(),
      },
    ]);
    setWaiting(false);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void send(draft);
  };

  const openLink = (to: string, note?: string) => {
    if (note && to.startsWith("/customize")) sessionStorage.setItem("mini.wraps.giftNote", note);
    sessionStorage.setItem(THREAD_KEY, JSON.stringify(messages.slice(-HISTORY_LIMIT)));
    const returnTo = hereNow();
    setOpen(false);
    navigate(to, { state: { returnTo } });
  };

  const rememberActive = (nextMessages: ChatMessage[] = messages) => {
    const now = new Date().toISOString();
    const next = threads.some((thread) => thread.id === activeId)
      ? threads.map((thread) => (thread.id === activeId ? { ...thread, messages: nextMessages.slice(-HISTORY_LIMIT), updatedAt: now } : thread))
      : activeId
        ? [{ id: activeId, messages: nextMessages.slice(-HISTORY_LIMIT), updatedAt: now }, ...threads]
        : threads;
    persistThreads(historyId, next);
    return next;
  };

  const startChat = () => {
    if (waiting) return;
    releaseMic();
    setQuery("");
    if (space === "ask" && messages.length === 0) {
      setPane("chat");
      return;
    }
    const id = newChatId();
    const now = new Date().toISOString();
    const next = [{ id, messages: [], updatedAt: now }, ...rememberActive()];
    skipHistorySave.current = true;
    setThreads(next);
    setSpace("ask");
    setActiveId(id);
    setMessages([]);
    setDraft("");
    setPane("chat");
    persistThreads(historyId, next);
  };

  const openThread = (id: string) => {
    if (waiting) return;
    const saved = rememberActive();
    const target = saved.find((thread) => thread.id === id);
    if (!target) return;
    skipHistorySave.current = true;
    setThreads(saved);
    setSpace(target.kind === "note" ? "note" : "ask");
    setActiveId(id);
    setMessages(target.messages);
    setDraft("");
    setPane("chat");
  };

  const openNotes = () => {
    if (waiting) return;
    releaseMic();
    const saved = rememberActive();
    const note = saved.find((thread) => thread.kind === "note") ?? {
      id: NOTE_THREAD,
      kind: "note" as const,
      messages: [],
      updatedAt: new Date().toISOString(),
    };
    const next = saved.some((thread) => thread.id === note.id) ? saved : [note, ...saved];
    skipHistorySave.current = true;
    setThreads(next);
    setSpace("note");
    setActiveId(note.id);
    setMessages(note.messages);
    setDraft("");
    setQuery("");
    setPane("chat");
  };

  const clearHistory = () => {
    if (waiting) return;
    releaseMic();
    const saved = rememberActive();
    const notes = saved.filter((thread) => thread.kind === "note");
    const id = newChatId();
    const fresh = { id, messages: [] as ChatMessage[], updatedAt: new Date().toISOString() };
    const next = [...notes, fresh];
    skipHistorySave.current = true;
    setThreads(next);
    setSpace("ask");
    setActiveId(id);
    setMessages([]);
    setDraft("");
    setQuery("");
    setPane("chat");
    persistThreads(historyId, next);
    localStorage.removeItem(historyKey(historyId));
  };

  const clearNotes = () => {
    if (waiting) return;
    releaseMic();
    const saved = rememberActive().map((thread) => (thread.kind === "note" ? { ...thread, messages: [] } : thread));
    skipHistorySave.current = true;
    setThreads(saved);
    setMessages([]);
    setDraft("");
    persistThreads(historyId, saved);
  };

  const micMessage =
    micNote === "denied"
      ? copy.micDenied
      : micNote === "unsupported"
        ? copy.micUnsupported
        : micNote === "quiet"
          ? copy.micQuiet
          : micNote === "failed"
            ? copy.micFailed
            : "";
  const chatting = messages.length > 0 || waiting;
  const savedThreads = threads.map((thread) => (thread.id === activeId ? { ...thread, messages } : thread));
  const questionChats = savedThreads.filter((thread) => thread.kind !== "note" && thread.messages.some((message) => message.role === "user"));
  const needle = query.trim().toLowerCase();
  const foundChats = needle
    ? savedThreads.filter((thread) => thread.messages.some((message) => message.role === "user" && message.text.toLowerCase().includes(needle)) || thread.messages.some((message) => message.text.toLowerCase().includes(needle)))
    : questionChats;
  const toggleSidebar = () => {
    if (sidebarOpen && pane !== "chat") setPane("chat");
    setSidebarOpen((current) => !current);
  };

  const chatTitle = (thread: ChatThread) => {
    const asked = thread.messages.find((message) => message.role === "user");
    return asked?.text ?? copy.newChat;
  };

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-label={copy.title}
          className="fixed inset-0 z-[60] flex overscroll-none bg-[#faf5ff] text-[#2d1b4a] md:inset-auto md:right-6 md:bottom-6 md:h-[min(40rem,calc(100dvh-3rem))] md:w-[28rem] md:overflow-hidden md:rounded-[2rem] md:border md:border-[#dfc9f2] md:shadow-[0_24px_80px_rgba(45,27,74,0.16)] dark:bg-[#100818] dark:text-white dark:md:border-white/10 dark:md:shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
        >
          {sidebarOpen && (
          <nav aria-label={copy.chats} className="flex h-full w-12 shrink-0 flex-col items-center gap-3 border-r border-[#dfc9f2] pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] md:pt-5 dark:border-white/10">
            <button
              type="button"
              aria-label={copy.closeSidebar}
              aria-pressed
              onClick={toggleSidebar}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ede0f8] text-[#2d1b4a] dark:bg-white/10 dark:text-white"
            >
              <PanelLeft size={18} strokeWidth={1.5} />
            </button>
            {(
              [
                { id: "new" as const, label: copy.newChat, icon: SquarePen },
                { id: "chats" as const, label: copy.recentChats, icon: MessageSquare },
                { id: "search" as const, label: copy.searchChats, icon: Search },
                { id: "notes" as const, label: copy.notes, icon: StickyNote },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const selected = item.id === "notes" ? space === "note" && pane === "chat" : item.id === "new" ? false : pane === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  aria-pressed={selected}
                  onClick={() => {
                    if (item.id === "new") startChat();
                    else if (item.id === "notes") openNotes();
                    else setPane(item.id);
                  }}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg text-[#2d1b4a]/70 dark:text-white/80",
                    selected && "bg-[#ede0f8] text-[#2d1b4a] dark:bg-white/10 dark:text-white",
                  )}
                >
                  <Icon size={18} strokeWidth={1.5} />
                </button>
              );
            })}
            <div className="mt-auto flex flex-col items-center gap-3">
              <div ref={languageMenu} className="relative">
                <button
                  type="button"
                  aria-expanded={languagesOpen}
                  aria-haspopup="listbox"
                  aria-label={copy.languages}
                  onClick={() => setLanguagesOpen((current) => !current)}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg text-[#2d1b4a]/70 dark:text-white/80",
                    languagesOpen && "bg-[#ede0f8] text-[#2d1b4a] dark:bg-white/10 dark:text-white",
                  )}
                >
                  <Languages size={18} strokeWidth={1.5} />
                </button>
                {languagesOpen && (
                  <div role="listbox" className="absolute bottom-0 left-[calc(100%+0.65rem)] z-20 min-w-28 rounded-2xl border border-[#dfc9f2] bg-white p-1 shadow-lg dark:border-white/10 dark:bg-[#241433]">
                    {LANGUAGES.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={language === item.id}
                        onClick={() => {
                          setLanguage(item.id);
                          setLanguagesOpen(false);
                        }}
                        className={cn(
                          "block w-full rounded-xl px-3 py-1.5 text-left text-[11px] font-semibold",
                          item.id === "ur" && "chat-urdu py-2 text-[15px] leading-8",
                          language === item.id ? "bg-[#2d1b4a] text-white dark:bg-white dark:text-[#2d1b4a]" : "text-[#2d1b4a] dark:text-white/85",
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                aria-label={copy.clearHistory}
                onClick={clearHistory}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#2d1b4a]/70 dark:text-white/80"
              >
                <Trash2 size={18} strokeWidth={1.5} />
              </button>
            </div>
          </nav>
          )}
          <div className="flex h-full min-w-0 flex-1 flex-col px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] md:pt-5 md:pb-4">
            <header className="flex items-center gap-2.5 border-b border-[#dfc9f2] pb-3 dark:border-white/10">
              {!sidebarOpen && (
                <button
                  type="button"
                  aria-label={copy.openSidebar}
                  aria-pressed={false}
                  onClick={toggleSidebar}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#2d1b4a] dark:text-white"
                >
                  <PanelLeft size={18} strokeWidth={1.5} />
                </button>
              )}
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ede0f8] font-display text-sm font-semibold text-[#7b35a8] dark:bg-white/10 dark:text-white">
                {initial}
              </span>
              <div className={cn("min-w-0 flex-1", urdu && "text-right")}>
                <p className={cn("text-[11px] font-medium tracking-wide text-[#896ba8] dark:text-white/55", urdu && "text-[14px] leading-7")}>{copy.welcome}</p>
                {name && (
                  <p className={cn("truncate font-display text-[15px] font-semibold tracking-tight text-[#2d1b4a] dark:text-white", urdu && "text-[16px] leading-8 font-normal")}>{name}</p>
                )}
              </div>
              <button
                type="button"
                aria-label={copy.close}
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ede0f8] text-[#2d1b4a] dark:bg-white/10 dark:text-white"
              >
                <X size={15} strokeWidth={1.75} />
              </button>
            </header>

            {pane !== "chat" ? (
              <div data-lenis-prevent className={cn("chat-scroll min-h-0 flex-1 py-4", urdu && "chat-urdu")}>
                {pane === "search" && (
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={copy.searchPlaceholder}
                    dir={urdu ? "rtl" : "ltr"}
                    className="mb-4 w-full rounded-full border border-[#dfc9f2] bg-[#ede0f8] px-4 py-2 text-sm text-[#2d1b4a] outline-none placeholder:text-[#896ba8] dark:border-white/10 dark:bg-white/10 dark:text-white dark:placeholder:text-white/45"
                  />
                )}
                {(pane === "search" ? foundChats : questionChats).length === 0 ? (
                  <p className="text-sm leading-6 text-[#896ba8] dark:text-white/60">{pane === "search" && needle ? copy.noMatches : copy.noChats}</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {(pane === "search" ? foundChats : questionChats).map((thread) => (
                      <li key={thread.id}>
                        <button
                          type="button"
                          onClick={() => openThread(thread.id)}
                          className={cn(
                            "w-full rounded-2xl px-3 py-2.5 text-left",
                            thread.id === activeId ? "bg-[#ede0f8] dark:bg-white/10" : "hover:bg-[#ede0f8]/70 dark:hover:bg-white/5",
                            urdu && "text-right",
                          )}
                        >
                          <p className="line-clamp-2 text-sm leading-5 text-[#2d1b4a] dark:text-white">{chatTitle(thread)}</p>
                          <p className="mt-1 text-[11px] text-[#896ba8] dark:text-white/45">{dayTitle(thread.updatedAt, copy, language)}</p>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
            <div
              ref={scroller}
              data-lenis-prevent
              className={cn(
                "min-h-0 flex-1",
                chatting ? "chat-scroll py-4" : "flex flex-col items-center justify-center text-center",
                urdu && "chat-urdu",
              )}
            >
              {chatting ? (
                <div className="flex flex-col gap-6">
                  {messages.map((message, index) => {
                    const title = dayTitle(message.at, copy, language);
                    const previous = index > 0 ? dayTitle(messages[index - 1].at, copy, language) : "";
                    const showDay = title !== previous;
                    const bubble =
                      message.role === "user" ? (
                        <p
                          dir={urdu ? "rtl" : "ltr"}
                          className={cn(
                            "max-w-[85%] self-end rounded-[1.25rem] bg-[#7b35a8] px-4 py-2.5 text-[13px] leading-5 font-bold text-white dark:bg-white dark:text-[#2d1b4a]",
                            urdu && "text-[15px] leading-8",
                          )}
                        >
                          {message.text}
                        </p>
                      ) : (
                        <div dir={urdu ? "rtl" : "ltr"} className="self-stretch">
                          <p className={cn("whitespace-pre-wrap text-[15px] leading-7 text-[#2d1b4a]/90 dark:text-white/90", urdu && "text-[16px] leading-[2.2]")}>{message.text}</p>
                          {message.note && !message.links?.some((link) => link.to.startsWith("/customize")) && (
                            <button type="button" onClick={() => openLink("/customize?card=1", message.note)} className="mt-3 text-xs font-semibold text-accent">
                              {copy.useNote}
                            </button>
                          )}
                          {message.links && message.links.some((link) => link.to.startsWith("/product/") || link.to.startsWith("/deal/") || link.to.startsWith("/customize")) && (
                            <div className="mt-4 flex flex-col gap-2">
                              {message.links.filter((link) => link.to.startsWith("/product/") || link.to.startsWith("/deal/") || link.to.startsWith("/customize")).map((link) => (
                                <button
                                  key={link.to}
                                  type="button"
                                  onClick={() => openLink(link.to, message.note)}
                                  className={cn(
                                    "flex items-center justify-between gap-3 rounded-2xl border border-[#dfc9f2] bg-[#ede0f8] px-3.5 py-3 text-left text-[13px] font-medium text-[#2d1b4a] dark:border-white/10 dark:bg-white/[0.04] dark:text-white",
                                    urdu && "py-3.5 text-[15px] leading-8",
                                  )}
                                >
                                  <span>{link.to.startsWith("/customize") || language === "en" ? link.label : (PAGE_NAMES[language][link.to] ?? link.label)}</span>
                                  <ChevronRight size={15} className={cn("shrink-0 text-accent", urdu && "rotate-180")} />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    return (
                      <div key={`${message.at ?? "saved"}-${index}`} className="flex flex-col gap-6">
                        {showDay && (
                          <p className={cn("text-center text-[11px] font-medium tracking-[0.14em] text-[#896ba8] uppercase dark:text-white/45", urdu && "text-[13px] leading-8 tracking-normal")}>
                            {title}
                          </p>
                        )}
                        {bubble}
                      </div>
                    );
                  })}
                  {waiting && (
                    <div className="flex items-center gap-1.5 px-1" aria-label={copy.waiting}>
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#2d1b4a]/50 dark:bg-white/70" />
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#2d1b4a]/35 dark:bg-white/50 [animation-delay:150ms]" />
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#2d1b4a]/20 dark:bg-white/30 [animation-delay:300ms]" />
                    </div>
                  )}
                </div>
              ) : (
                <div dir={urdu ? "rtl" : "ltr"} className="flex flex-col items-center">
                  <div className="relative mb-8 flex h-44 w-44 items-center justify-center">
                    <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(225,90,58,0.7),rgba(123,53,168,0.35)_46%,transparent_72%)]" />
                    <img src="/images/logo.png" alt="" className="relative h-28 w-28 rounded-full object-cover ring-1 ring-[#dfc9f2] dark:ring-white/30" />
                  </div>
                  <h2 className={cn("font-display text-[28px] font-semibold tracking-tight", urdu && "text-[26px] leading-[2.5] font-normal")}>{space === "note" ? copy.noteHeadline : copy.headline}</h2>
                  <p className={cn("mt-3 max-w-xs text-sm leading-6 text-[#896ba8] dark:text-white/70", urdu && "text-[16px] leading-[2.3]")}>{space === "note" ? copy.noteLine : copy.line}</p>
                  <div className="mt-6 flex flex-wrap justify-center gap-2">
                    {(space === "note" ? copy.noteStarters : copy.starters).map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        onClick={() => void send(starter)}
                        className={cn(
                          "rounded-full border border-[#dfc9f2] bg-[#ede0f8] px-3 py-1.5 text-xs font-medium text-[#2d1b4a] dark:border-white/15 dark:bg-white/5 dark:text-white/90",
                          urdu && "px-4 py-2 text-[15px] leading-[2.2]",
                        )}
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            )}

            {pane === "chat" && (hearing || micMessage) && (
              <p className={cn("mb-2 text-center text-[11px] text-[#896ba8] dark:text-white/70", urdu && "chat-urdu text-[14px] leading-[2]")}>
                {hearing ? copy.listening : micMessage}
              </p>
            )}

            {pane === "chat" && space === "note" && messages.length > 0 && (
              <button type="button" onClick={clearNotes} className={cn("mb-2 text-xs font-semibold text-[#896ba8] dark:text-white/55", urdu && "text-[15px] leading-8")}>
                {copy.clearNotes}
              </button>
            )}

            {pane === "chat" && <form onSubmit={onSubmit} className={cn("flex items-center gap-1 rounded-full border border-[#dfc9f2] bg-[#ede0f8] py-1.5 pr-1.5 pl-4 dark:border-white/10 dark:bg-white/10", urdu && "chat-urdu py-2.5", hearing && "border-accent/70")}>
              <input
                ref={field}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  if (micNote) setMicNote("");
                }}
                placeholder={hearing ? copy.listening : space === "note" ? copy.notePlaceholder : copy.placeholder}
                maxLength={2000}
                readOnly={hearing}
                dir={urdu ? "rtl" : "ltr"}
                className={cn(
                  "min-w-0 flex-1 bg-transparent text-sm text-[#2d1b4a] outline-none placeholder:text-[#896ba8] dark:text-white dark:placeholder:text-white/45",
                  urdu && "text-[16px] leading-[2.2]",
                )}
              />
              <div className="flex shrink-0 items-center">
                <button
                  type="button"
                  aria-label={hearing ? copy.stop : copy.speak}
                  aria-pressed={hearing}
                  disabled={waiting}
                  onClick={() => (hearing ? stopMic() : startMic())}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full text-[#2d1b4a] disabled:opacity-30 dark:text-white",
                    hearing && "animate-pulse bg-accent",
                  )}
                >
                  <Mic size={16} />
                </button>
                <button
                  type="submit"
                  aria-label={copy.send}
                  disabled={waiting || draft.trim().length === 0}
                  className="flex h-8 w-8 items-center justify-center text-[#2d1b4a] disabled:opacity-30 dark:text-white"
                >
                  <Send size={16} />
                </button>
              </div>
            </form>}
          </div>
        </section>
      )}

      {!open && (
        <div className="fixed right-3 bottom-28 z-[45] md:right-6 md:bottom-6">
          <button
            type="button"
            aria-label={copy.ask}
            onClick={() => setOpen(true)}
            className="grid h-14 w-14 place-items-center rounded-full bg-[#7b35a8] shadow-lg transition duration-200 ease-out hover:-translate-y-1 hover:scale-110 hover:shadow-xl active:-translate-y-1 active:scale-110 active:shadow-xl"
          >
            <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
              <rect x="15.1" y="3" width="1.8" height="3.2" rx="0.9" fill="white" />
              <circle cx="16" cy="2.6" r="1.6" fill="white" />
              <rect x="6" y="7" width="20" height="16" rx="6" fill="white" />
              <circle cx="12" cy="14" r="1.7" fill="#2d1b4a" />
              <circle cx="20" cy="14" r="1.7" fill="#2d1b4a" />
              <path d="M12.2 18.4h7.6" stroke="#2d1b4a" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}
