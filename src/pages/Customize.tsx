import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check, Circle, Gift, ImagePlus, Pencil, Plus, ShoppingBag, Star, Sun, Trash2 } from "lucide-react";
import { AddToCartButton } from "../components/AddToCartButton";
import { PrintPhotos } from "../components/PrintPhotos";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { shopFetch } from "../lib/shopApi";
import { cn, formatRs } from "../lib/cn";
import { readReturnTo } from "../lib/returnTo";
import { compressImage } from "../lib/compressImage";

interface PricedOption {
  name: string;
  price: number;
}

interface PricedAddon {
  key: string;
  label: string;
  price: number;
}

interface CustomExtra {
  id: string;
  name: string;
  price: number;
}

const FLOWER_OPTIONS: PricedOption[] = [
  { name: "Red Roses", price: 800 },
  { name: "White Flowers", price: 700 },
  { name: "Mixed Flowers", price: 650 },
];
const SINGLE_CHOCOLATES: PricedOption[] = [
  { name: "Snickers", price: 250 },
  { name: "KitKat", price: 200 },
];
const CHOCOLATE_BRANDS: Array<{ name: string; kinds: string[] }> = [
  {
    name: "Cadbury",
    kinds: ["Dairy Milk", "Bubbly", "Perk", "Oreo", "Roast Almond", "Crackle", "Fruit & Nut"],
  },
  {
    name: "Candyland",
    kinds: ["Sonnet", "Crown", "Now", "Opus", "Rush", "Cosmo", "Bliss"],
  },
];
const CHOCOLATE_OPTIONS: PricedOption[] = [
  ...SINGLE_CHOCOLATES,
  ...CHOCOLATE_BRANDS.flatMap((brand) =>
    brand.kinds.map((kind) => ({ name: `${brand.name} ${kind}`, price: 250 })),
  ),
];
const RIBBON_OPTIONS: PricedOption[] = [
  { name: "Gold", price: 150 },
  { name: "Black", price: 120 },
  { name: "Lilac", price: 150 },
  { name: "Maroon", price: 150 },
  { name: "White", price: 120 },
  { name: "Dark Purple", price: 150 },
];
const WRAPPING_OPTIONS: PricedOption[] = [
  { name: "Black", price: 200 },
  { name: "White", price: 200 },
  { name: "Peach", price: 200 },
  { name: "Pink", price: 200 },
  { name: "Purple", price: 200 },
  { name: "Gold", price: 200 },
];
const ADDON_OPTIONS: PricedAddon[] = [
  { key: "balloon", label: "Balloon", price: 150 },
  { key: "candle", label: "Candle", price: 250 },
  { key: "card", label: "Greeting Card", price: 150 },
  { key: "fairy_lights", label: "Fairy Lights", price: 400 },
  { key: "stickers", label: "Stickers", price: 100 },
];

const CUSTOM_PRICE_RULES: Array<{ keywords: string[]; price: number }> = [
  { keywords: ["perfume", "attar", "fragrance"], price: 1200 },
  { keywords: ["cake", "bento"], price: 900 },
  { keywords: ["hijab", "scarf", "dupatta", "clothes", "shirt"], price: 800 },
  { keywords: ["wallet"], price: 800 },
  { keywords: ["jhumka", "earring", "jewellery", "jewelry", "bangle", "necklace"], price: 700 },
  { keywords: ["orchid"], price: 900 },
  { keywords: ["rose", "lily", "tulip", "sunflower", "bouquet", "flower"], price: 700 },
  { keywords: ["quran", "verse jar"], price: 500 },
  { keywords: ["teddy", "soft toy", "bear"], price: 500 },
  { keywords: ["tumbler", "mug", "cup"], price: 450 },
  { keywords: ["memory box"], price: 800 },
  { keywords: ["collage"], price: 700 },
  { keywords: ["photo frame", "frame", "polaroid"], price: 450 },
  { keywords: ["fairy light", "fairy lights", "lights"], price: 400 },
  { keywords: ["dates", "nuts"], price: 400 },
  { keywords: ["chocolate", "dairy milk", "snickers", "kitkat"], price: 300 },
  { keywords: ["snack", "chips", "biscuit", "cookie"], price: 250 },
  { keywords: ["candle"], price: 250 },
  { keywords: ["scrunchie", "hair clip", "clip"], price: 200 },
  { keywords: ["wrap", "wrapping", "net", "tissue", "packaging"], price: 200 },
  { keywords: ["ribbon", "bow", "twine"], price: 150 },
  { keywords: ["card", "note"], price: 150 },
  { keywords: ["balloon"], price: 150 },
  { keywords: ["mehndi", "henna"], price: 150 },
];

function priceForCustomItem(raw: string): number {
  const text = raw.toLowerCase();

  const catalog = [...FLOWER_OPTIONS, ...CHOCOLATE_OPTIONS, ...RIBBON_OPTIONS];
  const catalogHit = catalog.find((opt) => text.includes(opt.name.toLowerCase()));
  if (catalogHit) return catalogHit.price;

  const addonHit = ADDON_OPTIONS.find((opt) => {
    const label = opt.label.replace(/[^a-z ]/gi, "").trim().toLowerCase();
    return label.length > 0 && text.includes(label);
  });
  if (addonHit) return addonHit.price;

  const rule = CUSTOM_PRICE_RULES.find((entry) =>
    entry.keywords.some((keyword) => text.includes(keyword)),
  );
  return rule?.price ?? 350;
}

function priceOf(options: PricedOption[], name: string) {
  return options.find((o) => o.name === name)?.price ?? 0;
}

function MultiPicker({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: PricedOption[];
  selected: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <div className="mb-8">
      <p className="mb-4 text-[11px] font-medium tracking-[0.18em] text-accent uppercase">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = selected.includes(opt.name);
          return (
            <button
              key={opt.name}
              type="button"
              onClick={() => onToggle(opt.name)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] transition",
                active
                  ? "border-accent bg-accent font-semibold text-white"
                  : "border-border bg-cream text-ink hover:border-accent/40",
              )}
            >
              {active && <Check size={12} />}
              {opt.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function fromParam(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function toggleValue(prev: string[], value: string) {
  return prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value];
}

type CountedItem = { name: string; quantity: number | "" };

function countedFromParam(raw: string | null): CountedItem[] {
  return fromParam(raw).map((name) => ({ name, quantity: "" }));
}

function toggleCounted(prev: CountedItem[], name: string): CountedItem[] {
  return prev.some((item) => item.name === name)
    ? prev.filter((item) => item.name !== name)
    : [...prev, { name, quantity: "" }];
}

function setCountedQuantity(prev: CountedItem[], name: string, raw: string): CountedItem[] {
  if (!raw) return prev.map((item) => (item.name === name ? { ...item, quantity: "" } : item));
  const next = Math.min(99, Math.max(1, Math.floor(Number(raw))));
  return prev.map((item) => (item.name === name ? { ...item, quantity: next } : item));
}

function countLabel(item: string | CountedItem) {
  if (typeof item === "string") return item;
  if (item.quantity === "") return item.name;
  return `${item.name} × ${item.quantity}`;
}

function missingCount(items: CountedItem[]) {
  return items.some((item) => item.quantity === "");
}

function CountedPicker({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: PricedOption[];
  selected: CountedItem[];
  onChange: (next: CountedItem[]) => void;
}) {
  return (
    <div className="mb-8">
      <p className="mb-4 text-[11px] font-medium tracking-[0.18em] text-accent uppercase">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = selected.some((item) => item.name === opt.name);
          return (
            <button
              key={opt.name}
              type="button"
              onClick={() => onChange(toggleCounted(selected, opt.name))}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] transition",
                active
                  ? "border-accent bg-accent font-semibold text-white"
                  : "border-border bg-cream text-ink hover:border-accent/40",
              )}
            >
              {active && <Check size={12} />}
              {opt.name}
            </button>
          );
        })}
      </div>
      {selected.length > 0 && (
        <div className="mt-3 space-y-2">
          {selected.map((item) => (
            <div key={item.name} className="flex items-center gap-3 rounded-2xl bg-cream px-3.5 py-2">
              <span className="min-w-0 flex-1 text-[13px] font-semibold text-ink">{item.name}</span>
              <label className="flex items-center gap-2 text-[12px] text-muted">
                How many
                <input
                  inputMode="numeric"
                  aria-label={`How many ${item.name}`}
                  value={item.quantity}
                  placeholder=""
                  onChange={(event) => {
                    onChange(setCountedQuantity(selected, item.name, event.target.value.replace(/[^\d]/g, "")));
                  }}
                  className="w-14 rounded-full border border-border bg-surface px-2 py-1.5 text-center text-sm font-semibold text-ink outline-none focus:border-accent"
                />
              </label>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function newExtraId() {
  return `extra-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function readGiftNote() {
  const note = sessionStorage.getItem("mini.wraps.giftNote") ?? "";
  if (note) sessionStorage.removeItem("mini.wraps.giftNote");
  return note;
}

let savedGiftNote: string | null = null;

function giftNoteOnce() {
  if (savedGiftNote === null) savedGiftNote = readGiftNote();
  return savedGiftNote;
}

export default function CustomizePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const returnTo = readReturnTo(location.state);
  const { addCustomGift } = useCart();
  const { user, loading } = useAuth();
  const { toast } = useToast();

  const [flowers, setFlowers] = useState<CountedItem[]>(() => countedFromParam(params.get("flowers")));
  const [chocolates, setChocolates] = useState<CountedItem[]>(() => countedFromParam(params.get("chocolates")));
  const [chocolateBrands, setChocolateBrands] = useState<string[]>([]);
  const [ribbon, setRibbon] = useState<string[]>(() => fromParam(params.get("ribbon")));
  const [wrapping, setWrapping] = useState<string[]>(() => fromParam(params.get("wrapping")));
  const [addons, setAddons] = useState<CountedItem[]>([]);
  const [message, setMessage] = useState(() => (params.get("fromAI") === "true" ? "" : params.get("message") || giftNoteOnce()));
  const [extras, setExtras] = useState<CustomExtra[]>(() => {
    const listed =
      params
        .get("extras")
        ?.split("||")
        .map((item) => item.trim())
        .filter(Boolean) ?? [];
    if (listed.length > 0) {
      return listed.map((name) => ({
        id: newExtraId(),
        name,
        price: priceForCustomItem(name),
      }));
    }
    return [];
  });
  const [customName, setCustomName] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [printNote, setPrintNote] = useState("");
  const photoInputRef = useRef<HTMLInputElement>(null);

  const lineItems = [
    ...extras.map((extra) => ({ group: "Custom", name: extra.name, price: extra.price })),
    ...flowers.map((item) => ({ group: "Flowers", name: countLabel(item), price: priceOf(FLOWER_OPTIONS, item.name) })),
    ...chocolates.map((item) => ({
      group: "Chocolates",
      name: countLabel(item),
      price: priceOf(CHOCOLATE_OPTIONS, item.name),
    })),
    ...wrapping.map((name) => ({ group: "Wrapping", name, price: priceOf(WRAPPING_OPTIONS, name) })),
    ...ribbon.map((name) => ({ group: "Ribbon", name, price: priceOf(RIBBON_OPTIONS, name) })),
    ...addons.map((item) => ({ group: "Add-Ons", name: countLabel(item), price: ADDON_OPTIONS.find((addon) => addon.label === item.name)?.price ?? 0 })),
  ];
  const hasSelection = lineItems.length > 0;
  const fromAI = params.get("fromAI") === "true";
  type SavedDraft = {
    id: string;
    price: number | null;
    status: "waiting" | "priced" | "cart";
    createdAt: string;
    quoteBy: string;
    shopNote: string;
    details: {
      flowers: Array<string | CountedItem>;
      chocolates: Array<string | CountedItem>;
      ribbon: string[];
      wrapping: string[];
      addons: Array<string | CountedItem>;
      extras: string[];
      message: string;
      printNote: string;
      photos: string[];
    };
  };
  const [drafts, setDrafts] = useState<SavedDraft[]>([]);
  const [savingDraft, setSavingDraft] = useState(false);

  const loadDrafts = async () => {
    if (!user) {
      setDrafts([]);
      return;
    }
    const result = await shopFetch("custom-drafts");
    const list = result?.ok ? result.data.drafts : null;
    if (Array.isArray(list)) setDrafts((list as SavedDraft[]).filter((draft) => draft.status !== "cart"));
  };

  useEffect(() => {
    void loadDrafts();
  }, [user?.id]);

  const goBack = () => {
    const current = window.history.state?.idx;
    if (returnTo && typeof returnTo.idx === "number" && typeof current === "number" && returnTo.idx < current) {
      navigate(returnTo.idx - current);
      return;
    }
    if (returnTo) {
      navigate(returnTo.path, { replace: true });
      return;
    }
    if (location.key !== "default") {
      navigate(-1);
      return;
    }
    navigate("/ai");
  };

  const handleAddCustom = () => {
    const name = customName.trim();
    if (!name) {
      toast("Write what you want to add.");
      return;
    }
    setExtras((prev) => [
      ...prev,
      { id: newExtraId(), name, price: priceForCustomItem(name) },
    ]);
    setCustomName("");
  };

  const handlePhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    try {
      const compressed = await Promise.all(Array.from(files).map((file) => compressImage(file)));
      setPhotos((prev) => [...prev, ...compressed]);
    } catch {
      toast("One of those photos could not be added. Try another image.");
    }
    if (photoInputRef.current) photoInputRef.current.value = "";
  };

  const saveDraft = async () => {
    if (!user) {
      navigate("/login", { state: { from: "/customize" } });
      return;
    }
    if (!hasSelection && !message.trim() && !printNote.trim() && photos.length === 0) {
      toast("Add at least one thing you want in the gift.");
      return;
    }
    if (missingCount(flowers) || missingCount(chocolates) || missingCount(addons)) {
      toast("Enter how many of each item you chose.");
      return;
    }
    setSavingDraft(true);
    const result = await shopFetch("save-custom-draft", {
      details: {
        flowers,
        chocolates,
        ribbon,
        wrapping,
        addons,
        extras: extras.map((extra) => extra.name),
        message,
        printNote,
        photos,
      },
    });
    setSavingDraft(false);
    if (!result?.ok) {
      toast(String(result?.data.error || "Could not save this draft."));
      return;
    }
    toast("Saved. The price will show here within 12 hours.");
    setFlowers([]);
    setChocolates([]);
    setChocolateBrands([]);
    setRibbon([]);
    setWrapping([]);
    setAddons([]);
    setExtras([]);
    setMessage("");
    setPrintNote("");
    setPhotos([]);
    await loadDrafts();
  };

  const addPricedDraft = async (draft: SavedDraft) => {
    if (!draft.price) return;
    const details = draft.details;
    try {
      await addCustomGift({
        name: "Custom Gift Hamper",
        price: draft.price,
        imageUrl: "",
        customDetails: {
          flowers: details.flowers.map(countLabel).join(", ") || "Not specified",
          chocolates: details.chocolates.map(countLabel).join(", ") || "Not specified",
          wrapping: [...(details.wrapping ?? []), ...details.extras].join(", ") || "Not specified",
          ribbon: details.ribbon.join(", ") || "Not specified",
          message: details.message,
          addons: details.addons.map(countLabel).join(", ") || "None",
          printNote: details.printNote,
          photos: details.photos.length > 0 ? details.photos : undefined,
        },
      });
    } catch {
      toast("Those photos could not be saved. Try fewer photos, then add to cart again.");
      return;
    }
    const used = await shopFetch("use-custom-draft", { id: draft.id });
    if (!used?.ok) {
      toast(String(used?.data.error || "Could not move this draft to your cart."));
      return;
    }
    setDrafts((current) => current.filter((item) => item.id !== draft.id));
    toast("Added to cart");
    navigate("/cart");
  };

  return (
    <div className="mx-auto max-w-6xl">
      {(returnTo || fromAI) && (
        <button
          type="button"
          onClick={goBack}
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink"
        >
          <ArrowLeft size={18} />
          Back
        </button>
      )}
      <p className="text-[11px] font-medium tracking-[0.18em] text-accent uppercase">Make it yours</p>
      <div className="mt-2 flex items-center gap-3">
        <h1 className="font-display text-[2rem] leading-none font-extrabold tracking-tight text-ink sm:text-5xl">Customize</h1>
        {fromAI && (
          <span className="rounded-full bg-accent px-2.5 py-1 text-[10px] font-semibold tracking-[0.14em] text-white uppercase">WrapWise</span>
        )}
      </div>
      <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted">
        Customize the gift for what they need. The price is set for your account and shows here within 12 hours.
      </p>
      <p className="mt-3 max-w-xl text-sm leading-6 text-ink">
        If an item is not available, we will tell you, and you can replace it with another item before checkout.
      </p>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-[28px] border border-border bg-surface p-5 sm:p-7">
          {!loading && !user && (
            <div className="mb-6 rounded-2xl bg-secondary px-4 py-4 text-sm leading-6 text-ink">
              <p>You can look through the choices. Sign in before you save a gift, so the price can be sent to your account.</p>
              <Link to="/login" state={{ from: "/customize" }} className="mt-3 inline-flex rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white">
                Sign in
              </Link>
            </div>
          )}
          <fieldset disabled={loading || !user} className="min-w-0 border-0 p-0 disabled:opacity-60">
      <div className="mb-8">
        <p className="mb-4 text-[11px] font-medium tracking-[0.18em] text-accent uppercase">Custom</p>
        <div className="flex gap-2">
          <input
            className="min-w-0 flex-1 rounded-full border border-border bg-cream px-4 py-3 text-sm outline-none focus:border-accent"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddCustom();
              }
            }}
            placeholder="e.g. Pink net wrapping with silk bow..."
          />
          <button
            type="button"
            onClick={handleAddCustom}
            className="flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-footer px-5 py-3 text-sm font-semibold text-white"
          >
            <Plus size={16} />
            Add
          </button>
        </div>
        {extras.length > 0 && (
          <div className="mt-3 space-y-2">
            {extras.map((extra) => (
              <div
                key={extra.id}
                className="flex items-center gap-2 rounded-2xl bg-cream px-3.5 py-2.5"
              >
                <Pencil size={14} className="text-accent" />
                <span className="min-w-0 flex-1 text-[13px] font-semibold text-ink">{extra.name}</span>
                <button
                  type="button"
                  onClick={() => setExtras((prev) => prev.filter((item) => item.id !== extra.id))}
                  className="ml-1 text-danger"
                  aria-label={`Remove ${extra.name}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mb-8">
        <p className="mb-4 text-[11px] font-medium tracking-[0.18em] text-accent uppercase">Chocolates</p>
        <div className="flex flex-wrap gap-2">
          {SINGLE_CHOCOLATES.map((opt) => {
            const active = chocolates.some((item) => item.name === opt.name);
            return (
              <button
                key={opt.name}
                type="button"
                onClick={() => setChocolates((prev) => toggleCounted(prev, opt.name))}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] transition",
                  active
                    ? "border-accent bg-accent font-semibold text-white"
                    : "border-border bg-cream text-ink hover:border-accent/40",
                )}
              >
                {active && <Check size={12} />}
                {opt.name}
              </button>
            );
          })}
          {CHOCOLATE_BRANDS.map((brand) => {
            const active = chocolateBrands.includes(brand.name);
            return (
              <button
                key={brand.name}
                type="button"
                onClick={() => {
                  if (active) {
                    setChocolateBrands((prev) => prev.filter((name) => name !== brand.name));
                    setChocolates((prev) => prev.filter((item) => !item.name.startsWith(`${brand.name} `)));
                    return;
                  }
                  setChocolateBrands((prev) => [...prev, brand.name]);
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] transition",
                  active
                    ? "border-accent bg-accent font-semibold text-white"
                    : "border-border bg-cream text-ink hover:border-accent/40",
                )}
              >
                {active && <Check size={12} />}
                {brand.name}
              </button>
            );
          })}
        </div>
        {chocolates.some((item) => SINGLE_CHOCOLATES.some((opt) => opt.name === item.name)) && (
          <div className="mt-3 space-y-2">
            {chocolates
              .filter((item) => SINGLE_CHOCOLATES.some((opt) => opt.name === item.name))
              .map((item) => (
                <div key={item.name} className="flex items-center gap-3 rounded-2xl bg-cream px-3.5 py-2">
                  <span className="min-w-0 flex-1 text-[13px] font-semibold text-ink">{item.name}</span>
                  <label className="flex items-center gap-2 text-[12px] text-muted">
                    How many
                    <input
                      inputMode="numeric"
                      aria-label={`How many ${item.name}`}
                      value={item.quantity}
                      onChange={(event) => {
                        setChocolates((prev) => setCountedQuantity(prev, item.name, event.target.value.replace(/[^\d]/g, "")));
                      }}
                      className="w-14 rounded-full border border-border bg-surface px-2 py-1.5 text-center text-sm font-semibold text-ink outline-none focus:border-accent"
                    />
                  </label>
                </div>
              ))}
          </div>
        )}
        {CHOCOLATE_BRANDS.filter((brand) => chocolateBrands.includes(brand.name)).map((brand) => (
          <div key={brand.name} className="mt-4 rounded-2xl bg-cream/70 p-3">
            <p className="mb-3 text-[12px] font-semibold text-ink">{brand.name}</p>
            <div className="flex flex-wrap gap-2">
              {brand.kinds.map((kind) => {
                const fullName = `${brand.name} ${kind}`;
                const active = chocolates.some((item) => item.name === fullName);
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setChocolates((prev) => toggleCounted(prev, fullName))}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] transition",
                      active
                        ? "border-accent bg-accent font-semibold text-white"
                        : "border-border bg-surface text-ink hover:border-accent/40",
                    )}
                  >
                    {active && <Check size={12} />}
                    {kind}
                  </button>
                );
              })}
            </div>
            {chocolates.some((item) => item.name.startsWith(`${brand.name} `)) && (
              <div className="mt-3 space-y-2">
                {chocolates
                  .filter((item) => item.name.startsWith(`${brand.name} `))
                  .map((item) => (
                    <div key={item.name} className="flex items-center gap-3 rounded-2xl bg-surface px-3.5 py-2">
                      <span className="min-w-0 flex-1 text-[13px] font-semibold text-ink">{item.name.replace(`${brand.name} `, "")}</span>
                      <label className="flex items-center gap-2 text-[12px] text-muted">
                        How many
                        <input
                          inputMode="numeric"
                          aria-label={`How many ${item.name}`}
                          value={item.quantity}
                          onChange={(event) => {
                            setChocolates((prev) => setCountedQuantity(prev, item.name, event.target.value.replace(/[^\d]/g, "")));
                          }}
                          className="w-14 rounded-full border border-border bg-cream px-2 py-1.5 text-center text-sm font-semibold text-ink outline-none focus:border-accent"
                        />
                      </label>
                    </div>
                  ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <CountedPicker
        label="Flowers"
        options={FLOWER_OPTIONS}
        selected={flowers}
        onChange={setFlowers}
      />
      <MultiPicker
        label="Wrapping"
        options={WRAPPING_OPTIONS}
        selected={wrapping}
        onToggle={(v) => setWrapping((prev) => toggleValue(prev, v))}
      />
      <MultiPicker
        label="Ribbon"
        options={RIBBON_OPTIONS}
        selected={ribbon}
        onToggle={(v) => setRibbon((prev) => toggleValue(prev, v))}
      />
      <CountedPicker
        label="Add-Ons"
        options={ADDON_OPTIONS.map((addon) => ({ name: addon.label, price: addon.price }))}
        selected={addons}
        onChange={setAddons}
      />

      <p className="mb-4 text-[11px] font-medium tracking-[0.18em] text-accent uppercase">Personalized Message</p>
      <textarea
        className="mb-8 min-h-32 w-full rounded-[24px] border border-border bg-cream p-4 text-sm leading-6 outline-none focus:border-accent"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Write a heartfelt message..."
      />

      <div>
        <p className="mb-1 text-[11px] font-medium tracking-[0.18em] text-accent uppercase">Photos for printing</p>
        <p className="mb-4 text-[13px] leading-5 text-muted">
          For memory boxes, collages, Polaroids, or frames. Add the photos in the order they should be printed.
        </p>
        <textarea
          className="mb-4 min-h-24 w-full rounded-[24px] border border-border bg-cream p-4 text-sm leading-6 outline-none focus:border-accent"
          value={printNote}
          onChange={(e) => setPrintNote(e.target.value)}
          placeholder="Design, size, frame, Polaroid, collage, or anything else about how these should be printed..."
        />
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handlePhotos(e.target.files)}
        />
        {photos.length > 0 && (
          <div className="mb-3">
            <PrintPhotos photos={photos} onRemove={(index) => setPhotos((prev) => prev.filter((_, i) => i !== index))} />
          </div>
        )}
        <button
          type="button"
          onClick={() => photoInputRef.current?.click()}
          className="flex items-center gap-2 rounded-full border border-dashed border-primary/40 bg-primary/5 px-4 py-2.5 text-[13px] font-semibold text-primary"
        >
          <ImagePlus size={16} />
          {photos.length === 0 ? "Attach photos" : "Add more photos"}
        </button>
      </div>
          </fieldset>
        </div>

      <aside className="lg:sticky lg:top-24">
      <div className="rounded-[28px] bg-secondary p-5 sm:p-7">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">Your request</h2>
        <p className="mt-3 text-sm leading-6 text-muted">Save this as a draft. The price will show on your account within 12 hours. You can add it to the cart after that.</p>
        {hasSelection || message.trim() || printNote.trim() || photos.length > 0 ? (
            <div className="mt-5 space-y-3">
            {lineItems.map((item, index) => (
              <div key={`${item.group}-${item.name}-${index}`} className="flex items-start gap-2">
                {item.group === "Custom" && <Pencil size={14} className="mt-0.5 text-accent" />}
                {item.group === "Flowers" && <Sun size={14} className="mt-0.5 text-accent" />}
                {item.group === "Chocolates" && <Gift size={14} className="mt-0.5 text-accent" />}
                {item.group === "Ribbon" && <Circle size={14} className="mt-0.5 text-accent" />}
                {item.group === "Wrapping" && <Circle size={14} className="mt-0.5 text-accent" />}
                {item.group === "Add-Ons" && <Star size={14} className="mt-0.5 text-accent" />}
                <span className="w-16 shrink-0 text-[13px] text-muted">{item.group}</span>
                <span className="min-w-0 flex-1 text-[13px] font-semibold break-words text-ink">{item.name}</span>
              </div>
            ))}
            {message.trim() && <p className="text-[13px] leading-5 text-ink">Note: {message}</p>}
            {printNote.trim() && <p className="text-[13px] leading-5 text-ink">Print: {printNote}</p>}
            {photos.length > 0 && (
              <div className="flex items-start gap-2">
                <ImagePlus size={14} className="mt-0.5 text-accent" />
                <span className="text-[13px] font-semibold text-ink">{photos.length} photos to print</span>
              </div>
            )}
            </div>
        ) : (
          <p className="mt-4 text-sm leading-6 text-muted">Choose what should be in the gift.</p>
        )}
      </div>

      <button
        type="button"
        onClick={() => void saveDraft()}
        disabled={loading || !user || savingDraft || (!hasSelection && !message.trim() && !printNote.trim() && photos.length === 0)}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(225,90,58,0.28)] disabled:opacity-50"
      >
        <ShoppingBag size={16} />
        {loading ? "Save draft" : user ? "Save draft" : "Sign in to save"}
      </button>
      </aside>
      </div>

      {user && drafts.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">Your drafts</h2>
          <ul className="mt-4 grid gap-4">
            {drafts.map((draft) => {
              const names = [...draft.details.extras, ...draft.details.flowers.map(countLabel), ...draft.details.chocolates.map(countLabel), ...draft.details.ribbon, ...(draft.details.wrapping ?? []), ...draft.details.addons.map(countLabel)];
              return (
                <li key={draft.id} className="rounded-[24px] border border-border bg-surface p-5">
                  <p className="text-[13px] leading-6 text-ink">{names.join(", ") || "Custom gift"}</p>
                  {draft.details.message && <p className="mt-2 text-sm leading-6 text-muted">{draft.details.message}</p>}
                  {draft.details.printNote && <p className="mt-2 text-sm leading-6 text-ink">{draft.details.printNote}</p>}
                  {draft.shopNote && (
                    <p className="mt-3 rounded-2xl bg-secondary px-4 py-3 text-sm leading-6 text-ink">From the shop: {draft.shopNote}</p>
                  )}
                  {draft.status === "waiting" && (
                    <p className="mt-3 text-sm font-medium text-primary">Price by {new Date(draft.quoteBy).toLocaleString("en-PK", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p>
                  )}
                  {draft.status === "priced" && draft.price && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="font-display text-2xl font-semibold text-ink">{formatRs(draft.price)}</p>
                      <AddToCartButton
                        onAdd={() => addPricedDraft(draft)}
                        className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white"
                      >
                        Add to cart
                      </AddToCartButton>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

    </div>
  );
}
