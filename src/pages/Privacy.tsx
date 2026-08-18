import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const SECTIONS = [
  {
    title: "Who we are",
    body: "mini.wraps is a gift boutique founded by Maniha Meeral. We wrap and deliver gift boxes, baskets, bouquets, and custom hampers.",
  },
  {
    title: "What we collect",
    body: "When you create an account we store your name, email, and password on this device. Orders, cart items, and your theme choice are also saved locally so you can pick up where you left off.",
  },
  {
    title: "How we use it",
    body: "We use this information to sign you in, place orders, remember your cart, and show your order history. We do not sell your details to anyone.",
  },
  {
    title: "Payments",
    body: "Checkout supports JazzCash, Sadapay, and Cash on Delivery. Payment details you enter stay with you and the payment method you choose. mini.wraps does not keep card numbers on this site.",
  },
  {
    title: "WrapWise AI",
    body: "If you use WrapWise, your quiz answers are sent only to create a gift idea. We do not use them for ads.",
  },
  {
    title: "Contact",
    body: "Questions about privacy can be sent to manihameeral@gmail.com or Instagram @mini.wraps.",
  },
];

export default function PrivacyPage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6 flex items-center gap-3">
        <button type="button" onClick={() => navigate(-1)} className="rounded-lg p-2 hover:bg-secondary">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-bold text-ink">Privacy</h1>
      </div>

      <p className="mb-6 text-sm leading-6 text-muted">
        Last updated August 2026. This note explains how mini.wraps handles your information.
      </p>

      <div className="space-y-4">
        {SECTIONS.map((section) => (
          <section key={section.title} className="rounded-2xl border border-border bg-surface p-4">
            <h2 className="mb-2 text-sm font-bold text-ink">{section.title}</h2>
            <p className="text-[13px] leading-6 text-muted">{section.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
