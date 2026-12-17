import { useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Gift, ImagePlus, LoaderCircle, ShoppingBag, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart, type CartItem } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { couponAmount, type Coupon } from "../data/coupons";
import { shopFetch } from "../lib/shopApi";
import { PAYMENT_ACCOUNTS } from "../data/paymentAccounts";
import { shippingFor } from "../data/products";
import { compressImage } from "../lib/compressImage";
import { makeOrderId, placeOrder } from "../lib/orders";
import { postalCodeError } from "../lib/postal";
import { cn, formatRs } from "../lib/cn";
import { readJson, removeKey, writeJson } from "../lib/storage";

type PaymentMethod = "jazzcash" | "sadapay" | "cod";

type SavedDelivery = {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
};

function deliveryKey(accountEmail: string) {
  return `@gift_shop_delivery_${accountEmail}`;
}

function loadDelivery(accountEmail: string | undefined) {
  if (!accountEmail) return null;
  return readJson<SavedDelivery | null>(deliveryKey(accountEmail), null);
}

const FIELD =
  "w-full rounded-md border border-black/15 bg-surface px-3 py-2.5 text-sm text-ink outline-none placeholder:text-muted/70 focus:border-ink";

const PAYMENTS: Array<{ id: PaymentMethod; label: string; detail: string }> = [
  { id: "jazzcash", label: "JazzCash", detail: "Pay the full amount now" },
  { id: "sadapay", label: "Sadapay", detail: "Pay the full amount now" },
  { id: "cod", label: "Cash on Delivery", detail: "Half now, half on delivery" },
];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-ink">{label}</span>
      {children}
    </label>
  );
}

function itemNote(item: CartItem) {
  const details = item.customDetails;
  if (!details) return "Gift";
  const note = [details.flowers, details.chocolates, details.wrapping, details.ribbon, details.addons, details.printNote]
    .filter((value) => value && value !== "Not specified" && value !== "None")
    .join(", ");
  return note || "Custom gift";
}

function LineThumb({ item }: { item: CartItem }) {
  const [broken, setBroken] = useState(false);
  if (item.imageUrl && !broken) {
    return (
      <img
        src={item.imageUrl}
        alt=""
        onError={() => setBroken(true)}
        className="h-14 w-14 shrink-0 rounded-md object-cover"
      />
    );
  }
  return (
    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
      <Gift size={18} />
    </span>
  );
}

function Row({ label, value, emphasize = false }: { label: string; value: string; emphasize?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm">
      <span className="text-muted">{label}</span>
      <span className={emphasize ? "font-semibold text-primary" : "text-ink"}>{value}</span>
    </div>
  );
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, subtotal, clear } = useCart();
  const { toast } = useToast();
  const saved = loadDelivery(user?.email);
  const accountEmail = user?.email ?? "";
  const [name, setName] = useState(saved?.name ?? "");
  const [phone, setPhone] = useState(saved?.phone ?? "");
  const [city, setCity] = useState(saved?.city ?? "");
  const [postalCode, setPostalCode] = useState(saved?.postalCode ?? "");
  const [address, setAddress] = useState(saved?.address ?? "");
  const [remember, setRemember] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [payment, setPayment] = useState<PaymentMethod | null>(null);
  const [placing, setPlacing] = useState(false);
  const [payNote, setPayNote] = useState(false);
  const [proof, setProof] = useState<string | null>(null);

  const couponOff = Math.min(couponAmount(subtotal, appliedCoupon), subtotal);
  const discount = couponOff;
  const shipping = shippingFor(subtotal);
  const total = subtotal - discount + shipping;
  const advance = Math.round(total * 0.5);
  const photoCount = items.reduce((sum, item) => sum + (item.customDetails?.photos?.length ?? 0), 0);

  const payNow = payment === "cod" ? advance : total;
  const methodName = payment === "sadapay" ? "Sadapay" : payment === "cod" ? "Cash on Delivery" : "JazzCash";
  const postalAlert = postalCode.trim() ? postalCodeError(postalCode, city) : null;
  const showPostalAlert = Boolean(postalAlert && (city.trim() || !/^[1-9]\d{4}$/.test(postalCode.trim())));

  const finishOrder = async (screenshot: string | null) => {
    const deliveryEmail = accountEmail.trim();
    if (!payment) return;
    setPlacing(true);
    const orderId = makeOrderId();

    const order = {
      id: orderId,
      items: items.map((i) => ({
        id: i.id,
        productId: i.productId,
        name: i.name,
        price: i.price,
        quantity: i.quantity,
        imageUrl: i.imageUrl,
        customDetails: i.customDetails,
      })),
      subtotal,
      shipping,
      discount,
      couponCode: appliedCoupon?.code,
      total,
      paymentMethod: payment,
      paymentProof: screenshot ?? undefined,
      deliveryName: name.trim(),
      deliveryEmail,
      deliveryPhone: phone.trim(),
      deliveryCity: city.trim(),
      deliveryPostalCode: postalCode.trim(),
      deliveryAddress: address.trim(),
      placedAt: new Date().toISOString(),
      status: (screenshot ? "processing" : "confirmed") as "processing" | "confirmed",
    };

    const saveError = await placeOrder(order);
    if (saveError) {
      setPlacing(false);
      toast(saveError, "error");
      return;
    }

    let mailed = false;
    if (screenshot) {
      try {
        const response = await fetch("/api/payment-proof", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId,
            method: payment,
            amount:
              payment === "cod"
                ? `${formatRs(advance)} advance of ${formatRs(total)}`
                : formatRs(total),
            name: name.trim(),
            email: deliveryEmail,
            phone: phone.trim(),
            city: city.trim(),
            address: address.trim(),
            items: items.map((item) => `${item.name} x${item.quantity}`).join(", "),
            image: screenshot,
          }),
        });
        const result = (await response.json()) as { mailed?: boolean };
        mailed = Boolean(result.mailed);
      } catch {
        mailed = false;
      }
    }

    if (user?.email) {
      const key = deliveryKey(user.email);
      if (remember) {
        writeJson(key, {
          name: name.trim(),
          email: deliveryEmail,
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
        } satisfies SavedDelivery);
      } else {
        removeKey(key);
      }
    }
    await clear();
    setPlacing(false);
    setPayNote(false);
    toast(
      screenshot
        ? mailed
          ? `Order ${order.id} placed. Your screenshot was sent for confirmation.`
          : `Order ${order.id} placed. The screenshot could not be emailed, so send it to manihameeral@gmail.com.`
        : payment === "cod"
          ? `Order ${order.id} confirmed. Pay ${formatRs(advance)} in advance and the balance on delivery.`
          : `Your order ${order.id} has been confirmed.`,
    );
    navigate("/orders");
  };

  const handlePlaceOrder = () => {
    const deliveryEmail = accountEmail.trim();
    if (!name.trim() || !deliveryEmail.includes("@") || !phone.trim() || !city.trim() || !postalCode.trim() || !address.trim()) {
      toast("Please fill in all delivery details.", "error");
      return;
    }
    const postalAlert = postalCodeError(postalCode, city);
    if (postalAlert) {
      toast(postalAlert, "error");
      return;
    }
    if (!payment) {
      toast("Please choose a payment method.", "error");
      return;
    }
    if (items.length === 0) {
      toast("Your cart is empty.", "error");
      return;
    }
    if (!proof) {
      toast("Attach a screenshot of the payment.", "error");
      setPayNote(true);
      return;
    }
    void finishOrder(proof);
  };

  const choosePayment = (method: PaymentMethod) => {
    if (method !== payment) setProof(null);
    setPayment(method);
    setPayNote(true);
  };

  const closeNote = () => {
    if (!placing) setPayNote(false);
  };

  const attachProof = async (file: File | undefined) => {
    if (!file) return;
    try {
      setProof(await compressImage(file, 1000, 0.7));
    } catch {
      toast("That screenshot could not be added. Try another image.", "error");
    }
  };

  const applyCoupon = async (e: FormEvent) => {
    e.preventDefault();
    const typed = couponInput.trim();
    if (!typed) {
      setAppliedCoupon(null);
      toast("Enter a coupon code.", "error");
      return;
    }
    const result = await shopFetch("check-coupon", { code: typed });
    const found = result?.data.coupon as Coupon | undefined;
    if (!result?.ok || !found?.code) {
      setAppliedCoupon(null);
      toast("That coupon code is not valid.", "error");
      return;
    }
    setAppliedCoupon(found);
    setCouponInput(found.code);
    toast(`${found.code} applied.`);
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center text-center">
        <ShoppingBag size={44} className="text-muted" />
        <h1 className="mt-4 text-[26px] font-bold tracking-tight text-ink">Nothing to check out</h1>
        <p className="mt-1.5 text-sm text-muted">Add a gift first, then come back to delivery and payment.</p>
        <button
          type="button"
          onClick={() => navigate("/shop")}
          className="mt-6 rounded-xl bg-accent px-7 py-3.5 text-sm font-bold text-white"
        >
          Shop Now
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      <button
        type="button"
        onClick={() => navigate("/cart")}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft size={16} />
        Back to cart
      </button>

      <div className="grid items-start gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <h1 className="mb-5 text-lg font-bold text-ink">Delivery Details</h1>
          <div className="space-y-4">
            <Field label="Email">
              <input
                className={FIELD}
                value={accountEmail}
                readOnly
                placeholder="Sign in to use your email"
                inputMode="email"
                autoComplete="email"
              />
              <p className="mt-1 text-xs text-muted">Order updates go to the email you signed in with.</p>
            </Field>
            <Field label="Full name">
              <input
                className={FIELD}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                autoComplete="off"
              />
            </Field>
            <Field label="Phone">
              <input
                className={FIELD}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03XX XXXXXXX"
                inputMode="tel"
                autoComplete="tel"
              />
            </Field>
            <Field label="Delivery address">
              <input
                className={FIELD}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House, street, and area"
                autoComplete="street-address"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="City">
                <input
                  className={FIELD}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  autoComplete="address-level2"
                />
              </Field>
              <Field label="Postal code">
                <input
                  className={cn(FIELD, showPostalAlert ? "border-accent" : "")}
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="31200"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  aria-invalid={showPostalAlert}
                />
                {showPostalAlert && (
                  <p role="alert" className="mt-1 text-xs font-medium text-accent">{postalAlert}</p>
                )}
              </Field>
            </div>
            <label className="flex items-start gap-2.5 pt-1 text-sm text-ink">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-primary"
              />
              <span>Save these details for next time</span>
            </label>
          </div>

          <h2 className="mt-8 mb-4 text-lg font-bold text-ink">Payment</h2>
          <div className="space-y-2.5">
            {PAYMENTS.map((opt) => {
              const active = payment === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => choosePayment(opt.id)}
                  aria-pressed={active}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-md border bg-surface px-3 py-2.5 text-left",
                    active ? "border-ink" : "border-black/15",
                  )}
                >
                  <span>
                    <span className="block text-sm font-medium text-ink">{opt.label}</span>
                    <span className="text-xs text-muted">{opt.detail}</span>
                  </span>
                  <span
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                      active ? "border-ink" : "border-black/30",
                    )}
                  >
                    {active && <span className="h-2 w-2 rounded-full bg-ink" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <aside>
          <h2 className="mb-5 text-lg font-bold text-ink">Order Summary</h2>
          <ul className="space-y-4">
            {items.map((item) => (
              <li key={item.id} className="flex gap-3">
                <LineThumb item={item} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                  <p className="truncate text-xs text-muted">{itemNote(item)}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm text-ink">{formatRs(item.price * item.quantity)}</p>
                  <p className="text-xs text-muted">Qty: {item.quantity}</p>
                </div>
              </li>
            ))}
          </ul>

          <form onSubmit={applyCoupon} className="mt-5 border-t border-black/10 pt-5">
            <p className="mb-3 text-sm font-bold text-ink">Coupon code</p>
            <div className="flex gap-2">
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Gift or discount code"
                className={FIELD}
              />
              <button
                type="submit"
                className="shrink-0 rounded-md bg-ink px-4 text-sm font-semibold text-white"
              >
                Apply
              </button>
            </div>
          </form>

          <div className="mt-5 space-y-4 border-t border-black/10 pt-5">
            <Row label="Subtotal" value={formatRs(subtotal)} />
            <Row label="Shipping" value={shipping === 0 ? "Free" : formatRs(shipping)} emphasize={shipping === 0} />
            {appliedCoupon && couponOff > 0 && (
              <Row label={appliedCoupon.code} value={`-${formatRs(couponOff)}`} emphasize />
            )}
            {photoCount > 0 && <Row label="Photos to print" value={String(photoCount)} />}
          </div>

          <div className="mt-5 flex items-end justify-between border-t border-black/10 pt-5">
            <span className="text-lg font-bold text-ink">Total</span>
            <span className="text-lg font-bold text-ink">{formatRs(total)}</span>
          </div>

          <button
            type="button"
            onClick={handlePlaceOrder}
            disabled={placing}
            className="mt-6 flex w-full items-center justify-center rounded-md bg-accent py-3.5 text-base font-bold text-white disabled:opacity-70"
          >
            {placing ? <LoaderCircle className="animate-spin" /> : "Confirm order"}
          </button>
        </aside>
      </div>

      {payNote && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-4 backdrop-blur-[2px] sm:items-center">
          <div className="w-full max-w-sm rounded-3xl bg-cream px-6 pt-5 pb-6">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-muted uppercase">{methodName}</p>
              <button type="button" onClick={closeNote} className="text-muted" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <h2 className="mt-2 text-[26px] font-bold tracking-tight text-ink">{formatRs(payNow)}</h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              {payment === "cod"
                ? `Send this advance now. ${formatRs(total - advance)} remains when the gift arrives.`
                : "Send this from your app, then keep the receipt."}
            </p>

            <div className="mt-5">
              {PAYMENT_ACCOUNTS.map((account) => (
                <div key={account.id} className="border-t border-border py-3">
                  <p className={cn("text-sm font-semibold", payment === account.id ? "text-primary" : "text-ink")}>
                    {account.label}
                  </p>
                  <p className="text-sm text-muted">{account.holder}</p>
                  <p className="text-sm text-ink">{account.number}</p>
                </div>
              ))}
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 border-t border-border py-3.5 text-sm font-medium text-ink">
              <ImagePlus size={18} className="text-primary" />
              {proof ? "Receipt added" : "Add the receipt"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  void attachProof(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            {proof && (
              <img src={proof} alt="Payment receipt" className="mb-4 max-h-36 w-full rounded-2xl object-cover" />
            )}

            <button
              type="button"
              onClick={closeNote}
              disabled={!proof}
              className="flex w-full items-center justify-center rounded-xl bg-accent py-3.5 text-[15px] font-bold text-white disabled:opacity-40"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
