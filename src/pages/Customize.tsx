import { useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check, Circle, Gift, ImagePlus, Info, Pencil, Plus, ShoppingBag, Star, Sun, Trash2 } from "lucide-react";
import { PrintPhotos } from "../components/PrintPhotos";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { cn, formatRs } from "../lib/cn";
import { readReturnTo } from "../lib/returnTo";
import { compressImage, MAX_PRINT_PHOTOS } from "../lib/compressImage";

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
  { name: "White Lilies", price: 700 },
  { name: "Sunflowers", price: 600 },
  { name: "Mixed Flowers", price: 650 },
  { name: "White Orchids", price: 900 },
  { name: "Tulips", price: 750 },
];
const CHOCOLATE_OPTIONS: PricedOption[] = [
  { name: "Snickers", price: 250 },
  { name: "KitKat", price: 200 },
  { name: "Dairy Milk", price: 300 },
  { name: "Dates & Nuts", price: 400 },
  { name: "M&M Mix", price: 250 },
  { name: "Dark Chocolate", price: 350 },
];
const RIBBON_OPTIONS: PricedOption[] = [
  { name: "Gold Ribbon", price: 150 },
  { name: "Ivory Ribbon", price: 120 },
  { name: "Black Ribbon", price: 120 },
  { name: "Lilac Ribbon", price: 150 },
  { name: "Blue Twine", price: 100 },
  { name: "Rose Gold Ribbon", price: 180 },
];
const ADDON_OPTIONS: PricedAddon[] = [
  { key: "balloon", label: "Balloon 🎈", price: 150 },
  { key: "candle", label: "Candle 🕯️", price: 250 },
  { key: "card", label: "Greeting Card 💌", price: 150 },
  { key: "fairy_lights", label: "Fairy Lights ✨", price: 400 },
  { key: "memory_box", label: "Memory Box", price: 800 },
  { key: "collage", label: "Photo Collage", price: 700 },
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
    <div className="mb-5">
      <p className="mb-2.5 text-sm font-semibold text-ink">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = selected.includes(opt.name);
          return (
            <button
              key={opt.name}
              type="button"
              onClick={() => onToggle(opt.name)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border-[1.5px] px-3.5 py-2 text-[13px]",
                active
                  ? "border-primary bg-primary/10 font-semibold text-primary"
                  : "border-border bg-surface text-ink",
              )}
            >
              {active && <Check size={12} className="text-primary" />}
              {opt.name}
              <span className={active ? "text-primary/80" : "text-muted"}>{formatRs(opt.price)}</span>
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

function newExtraId() {
  return `extra-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function CustomizePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const returnTo = readReturnTo(location.state);
  const { addCustomGift } = useCart();
  const { toast } = useToast();

  const [flowers, setFlowers] = useState<string[]>(() => fromParam(params.get("flowers")));
  const [chocolates, setChocolates] = useState<string[]>(() => fromParam(params.get("chocolates")));
  const [ribbon, setRibbon] = useState<string[]>(() => fromParam(params.get("ribbon")));
  const [addons, setAddons] = useState<string[]>([]);
  const [message, setMessage] = useState(params.get("message") ?? "");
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
    const wrapping = params.get("wrapping")?.trim();
    if (!wrapping) return [];
    return [{ id: newExtraId(), name: wrapping, price: priceForCustomItem(wrapping) }];
  });
  const [customName, setCustomName] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [showCustomNote, setShowCustomNote] = useState(false);
  const customNoteSeenRef = useRef(false);

  const selectedAddons = ADDON_OPTIONS.filter((a) => addons.includes(a.key));
  const lineItems = [
    ...extras.map((extra) => ({ group: "Custom", name: extra.name, price: extra.price })),
    ...flowers.map((name) => ({ group: "Flowers", name, price: priceOf(FLOWER_OPTIONS, name) })),
    ...chocolates.map((name) => ({
      group: "Chocolates",
      name,
      price: priceOf(CHOCOLATE_OPTIONS, name),
    })),
    ...ribbon.map((name) => ({ group: "Ribbon", name, price: priceOf(RIBBON_OPTIONS, name) })),
    ...selectedAddons.map((addon) => ({ group: "Add-Ons", name: addon.label, price: addon.price })),
  ];
  const total = lineItems.reduce((sum, item) => sum + item.price, 0);
  const hasSelection = lineItems.length > 0;
  const fromAI = params.get("fromAI") === "true";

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
    if (!customNoteSeenRef.current) {
      customNoteSeenRef.current = true;
      setShowCustomNote(true);
    }
  };

  const handlePhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = MAX_PRINT_PHOTOS - photos.length;
    if (remaining <= 0) {
      toast(`You can attach up to ${MAX_PRINT_PHOTOS} photos.`);
      return;
    }
    const picked = Array.from(files).slice(0, remaining);
    try {
      const compressed = await Promise.all(picked.map((file) => compressImage(file)));
      setPhotos((prev) => [...prev, ...compressed]);
      if (files.length > remaining) {
        toast(`Only ${MAX_PRINT_PHOTOS} photos can be attached. Extra files were skipped.`);
      }
    } catch {
      toast("One of those photos could not be added. Try another image.");
    }
    if (photoInputRef.current) photoInputRef.current.value = "";
  };

  const handleAddToCart = async () => {
    if (!hasSelection) {
      toast("Select at least one item first.");
      return;
    }
    try {
      await addCustomGift({
        name: "Custom Gift Hamper",
        price: total,
        imageUrl: "",
        customDetails: {
          flowers: flowers.join(", ") || "Not specified",
          chocolates: chocolates.join(", ") || "Not specified",
          wrapping:
            extras.map((extra) => `${extra.name} (${formatRs(extra.price)})`).join(", ") ||
            "Not specified",
          ribbon: ribbon.join(", ") || "Not specified",
          message,
          addons: selectedAddons.map((a) => a.label).join(", ") || "None",
          photos: photos.length > 0 ? photos : undefined,
        },
      });
    } catch {
      toast("Those photos could not be saved. Try fewer photos, then add to cart again.");
      return;
    }
    toast("Your custom gift has been added to cart.");
    navigate("/cart");
  };

  return (
    <div className="mx-auto max-w-3xl">
      {(returnTo || fromAI) && (
        <button
          type="button"
          onClick={goBack}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink"
        >
          <ArrowLeft size={18} />
          Back
        </button>
      )}
      <div className="mb-1.5 flex items-center gap-2.5">
        <h1 className="text-[26px] font-bold text-ink">Customize</h1>
        {fromAI && (
          <span className="rounded-md bg-gold px-2 py-0.5 text-[10px] font-bold text-ink">AI</span>
        )}
      </div>
      <p className="mb-4 text-sm text-muted">Build your perfect gift hamper</p>
      <div className="mb-7 flex items-start gap-2.5 rounded-[14px] border border-primary/20 bg-primary/5 p-3.5">
        <Info size={16} className="mt-0.5 shrink-0 text-primary" />
        <p className="text-[13px] leading-5 text-ink">
          The price of your custom hamper can be changed. It updates as you add or remove items, and
          the new total is shown at the bottom.
        </p>
      </div>

      <div className="mb-5">
        <p className="mb-2.5 text-sm font-semibold text-ink">Custom</p>
        <div className="flex gap-2">
          <input
            className="min-w-0 flex-1 rounded-xl border-[1.5px] border-border bg-surface p-3.5 text-sm outline-none focus:border-primary"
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
            className="flex shrink-0 flex-col items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white"
          >
            <span className="flex items-center gap-1.5">
              <Plus size={16} />
              Add
            </span>
            {customName.trim() && (
              <span className="text-[10px] font-semibold text-white/80">
                {formatRs(priceForCustomItem(customName))}
              </span>
            )}
          </button>
        </div>
        {extras.length > 0 && (
          <div className="mt-3 space-y-2">
            {extras.map((extra) => (
              <div
                key={extra.id}
                className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5"
              >
                <Pencil size={14} className="text-gold" />
                <span className="min-w-0 flex-1 text-[13px] font-semibold text-ink">{extra.name}</span>
                <span className="text-[13px] font-semibold text-primary">{formatRs(extra.price)}</span>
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

      <MultiPicker
        label="Flowers"
        options={FLOWER_OPTIONS}
        selected={flowers}
        onToggle={(v) => setFlowers((prev) => toggleValue(prev, v))}
      />
      <MultiPicker
        label="Chocolates"
        options={CHOCOLATE_OPTIONS}
        selected={chocolates}
        onToggle={(v) => setChocolates((prev) => toggleValue(prev, v))}
      />
      <MultiPicker
        label="Ribbon"
        options={RIBBON_OPTIONS}
        selected={ribbon}
        onToggle={(v) => setRibbon((prev) => toggleValue(prev, v))}
      />

      <div className="mb-5">
        <p className="mb-2.5 text-sm font-semibold text-ink">Add-Ons</p>
        <div className="flex flex-wrap gap-2">
          {ADDON_OPTIONS.map((addon) => {
            const active = addons.includes(addon.key);
            return (
              <button
                key={addon.key}
                type="button"
                onClick={() => setAddons((prev) => toggleValue(prev, addon.key))}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border-[1.5px] px-3.5 py-2 text-[13px]",
                  active
                    ? "border-gold bg-gold/20 font-semibold text-ink"
                    : "border-border bg-surface text-ink",
                )}
              >
                {active && <Check size={12} className="text-gold" />}
                {addon.label}
                <span className={active ? "text-ink/70" : "text-muted"}>{formatRs(addon.price)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="mb-2.5 text-sm font-semibold text-ink">Personalized Message</p>
      <textarea
        className="mb-7 min-h-20 w-full rounded-xl border-[1.5px] border-border bg-surface p-3.5 text-sm outline-none focus:border-primary"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Write a heartfelt message..."
      />

      <div className="mb-7">
        <p className="mb-1 text-sm font-semibold text-ink">Photos for printing</p>
        <p className="mb-3 text-[13px] leading-5 text-muted">
          For memory boxes, collages, Polaroids, or frames. Add up to {MAX_PRINT_PHOTOS} photos
          in the order they should be printed.
        </p>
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
          disabled={photos.length >= MAX_PRINT_PHOTOS}
          className="flex items-center gap-2 rounded-xl border-[1.5px] border-dashed border-primary/40 bg-primary/5 px-3.5 py-2.5 text-[13px] font-semibold text-primary disabled:opacity-50"
        >
          <ImagePlus size={16} />
          {photos.length === 0 ? "Attach photos" : "Add more photos"}
        </button>
      </div>

      <div className="mb-5 rounded-2xl border border-border bg-surface p-4">
        <h2 className="mb-3.5 text-base font-bold text-ink">Your Custom Gift</h2>
        {hasSelection || photos.length > 0 ? (
          <>
            {lineItems.map((item, index) => (
              <div key={`${item.group}-${item.name}-${index}`} className="mb-2.5 flex items-start gap-2">
                {item.group === "Custom" && <Pencil size={14} className="mt-0.5 text-gold" />}
                {item.group === "Flowers" && <Sun size={14} className="mt-0.5 text-gold" />}
                {item.group === "Chocolates" && <Gift size={14} className="mt-0.5 text-gold" />}
                {item.group === "Ribbon" && <Circle size={14} className="mt-0.5 text-gold" />}
                {item.group === "Add-Ons" && <Star size={14} className="mt-0.5 text-gold" />}
                <span className="w-16 shrink-0 text-[13px] text-muted">{item.group}</span>
                <span className="min-w-0 flex-1 text-[13px] font-semibold break-words text-ink">{item.name}</span>
                <span className="shrink-0 text-[13px] font-semibold text-primary">{formatRs(item.price)}</span>
              </div>
            ))}
            {photos.length > 0 && (
              <div className="mb-2.5 flex items-start gap-2">
                <ImagePlus size={14} className="mt-0.5 text-gold" />
                <span className="w-20 text-[13px] text-muted">Photos</span>
                <span className="flex-1 text-[13px] font-semibold text-ink">
                  {photos.length} to print, in this order
                </span>
              </div>
            )}
            {hasSelection && (
              <>
                <div className="my-3 border-t border-border" />
                <div className="flex items-center justify-between">
                  <p className="text-[13px] text-muted">Total</p>
                  <p className="text-lg font-bold text-primary">{formatRs(total)}</p>
                </div>
              </>
            )}
          </>
        ) : (
          <p className="text-sm text-muted">Select items to see their prices here.</p>
        )}
      </div>

      <button
        type="button"
        onClick={handleAddToCart}
        disabled={!hasSelection}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-4 text-base font-bold text-white disabled:opacity-50"
      >
        <ShoppingBag size={16} />
        Add to Cart
      </button>

      {showCustomNote && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-note-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-lg">
            <div className="mb-3 flex items-start gap-2.5">
              <Info size={18} className="mt-0.5 shrink-0 text-primary" />
              <p id="custom-note-title" className="text-[15px] leading-6 font-medium text-ink">
                It is better that you contact mini.wraps for better customer service
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowCustomNote(false)}
                className="flex-1 rounded-xl border border-border py-2.5 text-sm font-semibold text-ink"
              >
                OK
              </button>
              <button
                type="button"
                onClick={() => navigate("/contact")}
                className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-bold text-white"
              >
                Contact us
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
