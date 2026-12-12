import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { hereNow } from "../lib/returnTo";
import { ChevronRight, Mic, Send, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { shopFetch } from "../lib/shopApi";
import { cn } from "../lib/cn";

type Link = { label: string; to: string };
type ChatMessage = { role: "user" | "assistant"; text: string; links?: Link[] };
type Language = "en" | "ur" | "roman";

const LANG_KEY = "mini.wraps.chatLang";
const THREAD_KEY = "mini.wraps.assistantReturn";
const HISTORY_LIMIT = 40;

function historyKey(userId: string) {
  return `mini.wraps.chatHistory.${userId}`;
}

function readStored(raw: string | null): ChatMessage[] {
  try {
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const record = item as { role?: unknown; text?: unknown; links?: unknown };
      const text = typeof record.text === "string" ? record.text : "";
      if (!text) return [];
      const links = Array.isArray(record.links)
        ? record.links.flatMap((link) => {
            if (!link || typeof link !== "object") return [];
            const row = link as { label?: unknown; to?: unknown };
            if (typeof row.label !== "string" || typeof row.to !== "string") return [];
            if (!row.to.startsWith("/product/") && !row.to.startsWith("/deal/")) return [];
            return [{ label: row.label, to: row.to }];
          })
        : undefined;
      return [{ role: record.role === "assistant" ? "assistant" as const : "user" as const, text, links }];
    }).slice(-HISTORY_LIMIT);
  } catch {
    return [];
  }
}

function readHistory(key: string): ChatMessage[] {
  return readStored(localStorage.getItem(key));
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
    micDenied: string;
    micUnsupported: string;
    micQuiet: string;
    micFailed: string;
  }
> = {
  en: {
    ask: "Ask",
    title: "Ask mini.wraps",
    welcome: "Welcome",
    headline: "Looking for a gift?",
    line: "Ask about anything.",
    starters: ["How do I order?", "Where is my order?", "Shipping cost"],
    placeholder: "Ask anything…",
    waiting: "Looking that up…",
    error: "The assistant could not answer just now. The FAQ still has shipping, payment, and cancellation.",
    close: "Close assistant",
    send: "Send",
    speak: "Speak",
    stop: "Stop listening",
    listening: "Listening…",
    micDenied: "Allow the microphone, then try again.",
    micUnsupported: "Voice input is not available in this browser.",
    micQuiet: "No speech heard. Try again.",
    micFailed: "The microphone did not catch that. Try again.",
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
    micDenied: "مائیکروفون کی اجازت دیں، پھر دوبارہ بولیں۔",
    micUnsupported: "اس براؤزر میں آواز سے پوچھنا موجود نہیں۔",
    micQuiet: "آواز نہیں آئی۔ دوبارہ بولیں۔",
    micFailed: "آواز صاف نہیں آئی۔ دوبارہ بولیں۔",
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
    micDenied: "Microphone ki ijazat dein, phir dobara bolein.",
    micUnsupported: "Is browser mein awaz se poochna maujood nahi.",
    micQuiet: "Awaz nahi aai. Dobara bolein.",
    micFailed: "Awaz saaf nahi aai. Dobara bolein.",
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
  const historyId = user?.id;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const skipHistorySave = useRef(true);
  const holdThread = useRef(false);
  const scroller = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<ShopSpeechRecognition | null>(null);
  const languageMenu = useRef<HTMLDivElement>(null);
  const spokenPrefix = useRef("");
  const copy = COPY[language];
  const urdu = language === "ur";

  useEffect(() => {
    localStorage.setItem(LANG_KEY, language);
  }, [language]);

  useEffect(() => {
    localStorage.removeItem("mini.wraps.chatHistory.guest");
    localStorage.removeItem("mini.wraps.chatHistory.undefined");
  }, []);

  useEffect(() => {
    const returned = readStored(sessionStorage.getItem(THREAD_KEY));
    if (!returned.length) return;
    holdThread.current = true;
    skipHistorySave.current = true;
    setMessages(returned);
    setOpen(true);
    const clearSaved = window.setTimeout(() => sessionStorage.removeItem(THREAD_KEY), 0);
    return () => window.clearTimeout(clearSaved);
  }, []);

  useEffect(() => {
    if (holdThread.current) return;
    if (!open && !historyId) setMessages([]);
  }, [open, historyId]);

  useEffect(() => {
    if (holdThread.current) {
      if (authLoading) return;
      holdThread.current = false;
      skipHistorySave.current = true;
      return;
    }
    if (authLoading) return;
    skipHistorySave.current = true;
    setMessages(historyId ? readHistory(historyKey(historyId)) : []);
  }, [historyId, authLoading]);

  useEffect(() => {
    if (authLoading || typeof historyId !== "string" || !historyId) return;
    if (skipHistorySave.current) {
      skipHistorySave.current = false;
      return;
    }
    localStorage.setItem(historyKey(historyId), JSON.stringify(messages.slice(-HISTORY_LIMIT)));
  }, [messages, historyId, authLoading]);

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
    const history = [...messages, { role: "user" as const, text: question }];
    setMessages(history);
    setDraft("");
    setWaiting(true);
    const result = await shopFetch("ask", {
      language,
      messages: history.map((message) => ({ role: message.role, text: message.text })),
    });
    const answer = result?.ok && typeof result.data.answer === "string" ? result.data.answer : "";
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
      },
    ]);
    setWaiting(false);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void send(draft);
  };

  const openLink = (to: string) => {
    sessionStorage.setItem(THREAD_KEY, JSON.stringify(messages.slice(-HISTORY_LIMIT)));
    const returnTo = hereNow();
    setOpen(false);
    navigate(to, { state: { returnTo } });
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
  const who = user?.name ?? "mini.wraps";

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-label={copy.title}
          className="fixed inset-0 z-[60] flex flex-col overscroll-none bg-[#100818] text-white md:inset-auto md:right-6 md:bottom-6 md:h-[min(40rem,calc(100dvh-3rem))] md:w-[26rem] md:overflow-hidden md:rounded-[2rem] md:border md:border-white/10 md:shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
        >
          <div className="flex h-full w-full flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] md:pt-5 md:pb-4">
            <header className="flex items-center gap-3">
              {user?.avatarUri ? (
                <img src={user.avatarUri} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-semibold">
                  {who.charAt(0).toUpperCase()}
                </span>
              )}
              <div className={cn("min-w-0 flex-1", urdu && "chat-urdu")}>
                <p className={cn("text-xs text-white/60", urdu && "text-[14px] leading-8")}>{copy.welcome}</p>
                <p className={cn("truncate text-sm font-semibold", urdu && "text-[15px] leading-8")}>{who}</p>
              </div>
              <div dir="ltr" className="flex shrink-0 items-center gap-2">
                <div ref={languageMenu} className="relative">
                  <button
                    type="button"
                    aria-expanded={languagesOpen}
                    aria-haspopup="listbox"
                    aria-label={LANGUAGES.find((item) => item.id === language)?.label}
                    onClick={() => setLanguagesOpen((current) => !current)}
                    className={cn(
                      "rounded-full border border-accent bg-white px-2.5 py-1 text-[11px] font-semibold text-ink shadow-[0_0_12px_rgba(225,90,58,0.45)]",
                      language === "ur" && "chat-urdu px-3 py-1.5 text-[15px] leading-8",
                    )}
                  >
                    {LANGUAGES.find((item) => item.id === language)?.label}
                  </button>
                  {languagesOpen && (
                    <div role="listbox" className="absolute top-[calc(100%+0.45rem)] right-0 z-10 min-w-28 rounded-2xl border border-white/10 bg-[#241433] p-1 shadow-lg">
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
                            language === item.id ? "bg-white text-ink" : "text-white/85",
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
                  aria-label={copy.close}
                  onClick={() => setOpen(false)}
                  className="flex h-7 w-7 items-center justify-center text-white"
                >
                  <X size={14} strokeWidth={1.75} />
                </button>
              </div>
            </header>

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
                  {messages.map((message, index) =>
                    message.role === "user" ? (
                      <p
                        key={`${message.role}-${index}`}
                        dir={urdu ? "rtl" : "ltr"}
                        className={cn(
                          "max-w-[85%] self-end rounded-[1.25rem] bg-white px-4 py-2.5 text-[13px] leading-5 font-bold text-ink",
                          urdu && "text-[15px] leading-8",
                        )}
                      >
                        {message.text}
                      </p>
                    ) : (
                      <div key={`${message.role}-${index}`} dir={urdu ? "rtl" : "ltr"} className="self-stretch">
                        <p className={cn("text-[15px] leading-7 text-white/90", urdu && "text-[16px] leading-[2.2]")}>{message.text}</p>
                        {message.links && message.links.some((link) => link.to.startsWith("/product/") || link.to.startsWith("/deal/")) && (
                          <div className="mt-4 flex flex-col gap-2">
                            {message.links.filter((link) => link.to.startsWith("/product/") || link.to.startsWith("/deal/")).map((link) => (
                              <button
                                key={link.to}
                                type="button"
                                onClick={() => openLink(link.to)}
                                className={cn(
                                  "flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-left text-[13px] font-medium text-white",
                                  urdu && "py-3.5 text-[15px] leading-8",
                                )}
                              >
                                <span>{language === "en" ? link.label : (PAGE_NAMES[language][link.to] ?? link.label)}</span>
                                <ChevronRight size={15} className={cn("shrink-0 text-accent", urdu && "rotate-180")} />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ),
                  )}
                  {waiting && (
                    <div className="flex items-center gap-1.5 px-1" aria-label={copy.waiting}>
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white/70" />
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white/50 [animation-delay:150ms]" />
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white/30 [animation-delay:300ms]" />
                    </div>
                  )}
                </div>
              ) : (
                <div dir={urdu ? "rtl" : "ltr"} className="flex flex-col items-center">
                  <div className="relative mb-8 flex h-44 w-44 items-center justify-center">
                    <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(225,90,58,0.7),rgba(123,53,168,0.35)_46%,transparent_72%)]" />
                    <img src="/images/logo.png" alt="" className="relative h-28 w-28 rounded-full object-cover ring-1 ring-white/30" />
                  </div>
                  <h2 className={cn("font-display text-[28px] font-semibold tracking-tight", urdu && "text-[26px] leading-[2.5] font-normal")}>{copy.headline}</h2>
                  <p className={cn("mt-3 max-w-xs text-sm leading-6 text-white/70", urdu && "text-[16px] leading-[2.3]")}>{copy.line}</p>
                  <div className="mt-6 flex flex-wrap justify-center gap-2">
                    {copy.starters.map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        onClick={() => void send(starter)}
                        className={cn(
                          "rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/90",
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

            {(hearing || micMessage) && (
              <p className={cn("mb-2 text-center text-[11px] text-white/70", urdu && "chat-urdu text-[14px] leading-[2]")}>
                {hearing ? copy.listening : micMessage}
              </p>
            )}

            <form onSubmit={onSubmit} className={cn("flex items-center gap-1 rounded-full border border-white/10 bg-white/10 py-1.5 pr-1.5 pl-4", urdu && "chat-urdu py-2.5", hearing && "border-accent/70")}>
              <input
                ref={field}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  if (micNote) setMicNote("");
                }}
                placeholder={hearing ? copy.listening : copy.placeholder}
                maxLength={500}
                readOnly={hearing}
                dir={urdu ? "rtl" : "ltr"}
                className={cn(
                  "min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/45",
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
                    "flex h-8 w-8 items-center justify-center rounded-full text-white disabled:opacity-30",
                    hearing && "animate-pulse bg-accent",
                  )}
                >
                  <Mic size={16} />
                </button>
                <button
                  type="submit"
                  aria-label={copy.send}
                  disabled={waiting || draft.trim().length === 0}
                  className="flex h-8 w-8 items-center justify-center text-white disabled:opacity-30"
                >
                  <Send size={16} />
                </button>
              </div>
            </form>
          </div>
        </section>
      )}

      {!open && (
        <div className="fixed right-3 bottom-24 z-[45] md:right-6 md:bottom-6">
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
