import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  Gift,
  Mail,
  Package,
  ScrollText,
  Wallet,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { FREE_SHIPPING_FROM, SHIPPING } from "../data/products";
import { formatRs } from "../lib/cn";

type Item = { id?: string; q: string; a?: string; points?: string[] };
type Section = { category: string; icon: LucideIcon; items: Item[] };

const FAQ_DATA: Section[] = [
  {
    category: "Orders",
    icon: Package,
    items: [
      {
        q: "How do I place an order?",
        a: "Browse our shop, add items to your cart, and proceed to checkout. You can choose between JazzCash, Sadapay, or Cash on Delivery.",
      },
      {
        q: "Can I customize my gift?",
        a: "Yes! Use the Customize tab to build a fully personalized gift hamper. Choose your flowers, chocolates, ribbon, add-ons, write a personal message, and attach photos for memory boxes or collages.",
      },
      {
        q: "How long does delivery take?",
        a: "Standard delivery is estimated at 4 to 5 business days. Same-day delivery happens only when mini.wraps confirms it. Checkout accepts the order when the postal code belongs to that city.",
      },
      {
        q: "Can I cancel or modify my order?",
        a: "You can cancel an order within 24 hours of placing it, before it is delivered. Open the order and choose Cancel order.",
      },
      {
        q: "When is shipping free?",
        a: `Shipping is free from ${formatRs(FREE_SHIPPING_FROM)}.`,
      },
      {
        q: "If I cancel my order, will my payment be refunded?",
        a: "If you paid by JazzCash or Sadapay and cancel within 24 hours, before the gift is made, the full amount is sent back to the same number. Cash on delivery has nothing to return. After the gift is being made, or after it is delivered, the payment is not refunded unless the gift arrives damaged.",
      },
    ],
  },
  {
    category: "WrapWise",
    icon: Zap,
    items: [
      {
        q: "What is WrapWise AI?",
        a: "WrapWise is our smart gifting assistant. Answer a quiz about the recipient, gender, age, region and location, occasion, personality, interest, and budget. It suggests two gifts from the mini.wraps shop and two original ideas based on the quiz that are not sold in the shop.",
      },
      {
        q: "What is Ask mini.wraps?",
        a: "Ask mini.wraps is the chat on the shop pages. It answers in English, Urdu, or Roman Urdu, about the website, the catalog, the shop rules, and your own orders. WrapWise is separate: that quiz suggests two shop gifts and two original ideas.",
      },
      {
        q: "Is WrapWise AI free to use?",
        a: "Yes, WrapWise AI is completely free for all mini.wraps customers.",
      },
      {
        q: "Can I customize the AI recommendation?",
        a: 'Yes. After WrapWise suggests an idea, tap "Customize" to tweak it, or "Add to Cart" to order it as a custom hamper.',
      },
    ],
  },
  {
    category: "Payment",
    icon: Wallet,
    items: [
      {
        q: "What payment methods do you accept?",
        a: "We accept JazzCash, Sadapay, and Cash on Delivery. For COD, a 50% advance payment is required before dispatch.",
      },
      {
        q: "Is my payment information safe?",
        a: "All payment transactions are handled securely. We do not store any card or account details on our servers.",
      },
      {
        q: "What is the Cash on Delivery advance policy?",
        a: "For COD orders, 50% of the total amount must be paid in advance via JazzCash or Sadapay. The remaining 50% is due upon delivery.",
      },
    ],
  },
  {
    category: "Gifts",
    icon: Gift,
    items: [
      {
        q: "What types of gifts do you offer?",
        a: "We offer luxury gift boxes, bouquets, gift baskets, custom hampers, Eid/Ramadan specials, and birthday collections, all customizable.",
      },
      {
        q: "Can I add a personal message to my gift?",
        a: "Yes! Every order includes a free personalized message card. Add your message in the Customize screen or at checkout.",
      },
      {
        q: "Can I send photos for a memory box or collage?",
        a: "Yes. On the Customize screen, attach photos in the order they should be printed. They stay with your order so Maniha knows exactly what to print.",
      },
      {
        q: "Do you offer bulk or corporate gifting?",
        a: "Yes, we cater to bulk and corporate orders. Contact us at manihameeral@gmail.com for special pricing and packages.",
      },
    ],
  },
  {
    category: "Contact",
    icon: Mail,
    items: [
      {
        q: "How can I contact mini.wraps?",
        a: "Email us at manihameeral@gmail.com or message us on Instagram @mini.wraps. Available hours are 10 AM to 10 PM.",
      },
      {
        q: "What if my gift arrives damaged?",
        a: "We are sorry to hear that! You can return a damaged item within 7 days of delivery. Please send us photos and we will arrange a replacement or refund.",
      },
    ],
  },
  {
    category: "Policies",
    icon: ScrollText,
    items: [
      {
        id: "terms",
        q: "Terms of service",
        points: [
          "mini.wraps is operated by Maniha Meeral. By placing an order, you agree to these terms.",
          "Prices are in Pakistani rupees. The amount due is the total shown at checkout, including any shipping charge.",
          "Gifts are handmade to order. Colour, flowers, and arrangement may differ slightly from the photographs, and that difference is not a defect.",
          "Please check names, messages, photos, and custom choices before you order. We make the gift from the details you submit.",
          "We accept an order when we confirm it. We may refuse an order we cannot fulfil, and we will tell you if we do.",
          "For Cash on Delivery, you pay 50% of the order total in advance by JazzCash or Sadapay. The balance is due on delivery. We do not dispatch the order until that advance is received.",
          "To cancel or change an order, email manihameeral@gmail.com as soon as possible, between 10:00 a.m. and 10:00 p.m. Once making has started, we may be unable to cancel the order or refund the advance.",
          "Cakes need at least 3 days of notice, and custom hamper deals at least 1 week. Delivery times are estimates, not guaranteed dates.",
          "Custom, personalised, and perishable gifts cannot be returned because you changed your mind. If a gift arrives damaged or not as ordered, contact us within 7 days of delivery with photographs. We will replace that item or refund its price.",
          "Our liability for an order is limited to the price you paid for the affected item, except where the law of Pakistan does not allow that limit. These terms are governed by the laws of Pakistan.",
        ],
      },
      {
        id: "privacy",
        q: "Privacy policy",
        points: [
          "We collect your name and email when you create an account, and your name, email, phone number, city, postal code, and delivery address when you place an order. Saved delivery details stay on this device only if you tick that choice.",
          "Your account and orders are stored for mini.wraps on the shop server. Your cart stays in this browser. If you subscribe to offers, we also keep that email address so we can send them.",
          "If you use WrapWise, your quiz answers may be processed by Google Gemini to suggest a gift. If you use Ask mini.wraps, your question may be processed the same way, together with shop prices and, when you are signed in, your own order status. We do not send your phone number, delivery address, or payment screenshot, and we do not use these questions for advertising.",
          "We do not collect or store card numbers or wallet passwords. Payments made through JazzCash or Sadapay are handled by those services.",
          "We do not sell your personal information. To ask about it, or to have a subscribed email removed, write to manihameeral@gmail.com.",
        ],
      },
      {
        id: "shipping",
        q: "Shipping policy",
        points: [
          `Shipping is a flat charge of ${formatRs(SHIPPING)} per order, added to the total at checkout. Shipping is free when the order subtotal is ${formatRs(FREE_SHIPPING_FROM)} or more.`,
          "We deliver to the city and address you enter at checkout. Standard delivery is estimated at 4 to 5 business days. Same-day delivery applies only if we confirm it. These times are estimates, not guaranteed dates.",
          "Please give a complete address and a phone number we can reach. We are not responsible for delay caused by an incorrect address or by the recipient being unavailable.",
          "If a gift arrives damaged or not as ordered, contact us within 7 days of delivery and send photographs. We will replace that item or refund its price. Custom, personalised, and perishable gifts cannot be returned for a change of mind.",
        ],
      },
    ],
  },
];

function FAQItem({ id, q, a, points }: Item) {
  const { hash } = useLocation();
  // a link like /faq#privacy opens this question
  const [open, setOpen] = useState(() => Boolean(id) && hash === `#${id}`);
  const ref = useRef<HTMLDivElement>(null);

  // ...and scrolls it into view
  useEffect(() => {
    if (!id || hash !== `#${id}`) return;
    const t = window.setTimeout(() => {
      setOpen(true);
      ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 150);
    return () => window.clearTimeout(t);
  }, [hash, id]);

  return (
    <div ref={ref} id={id} className="scroll-mt-24 border-b border-border">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 py-3.5 text-left"
      >
        <span className="flex-1 text-[15px] font-medium leading-5 text-ink">{q}</span>
        <ChevronDown
          size={18}
          className={`shrink-0 text-muted transition ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="pb-4">
          {a && <p className="text-sm leading-6 text-muted">{a}</p>}
          {points && (
            <ul className="space-y-2.5">
              {points.map((pt) => (
                <li key={pt} className="flex items-start gap-2.5 text-sm leading-6 text-muted">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {pt}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default function FAQPage() {
  const navigate = useNavigate();
  return (
    <div className="mx-auto max-w-lg pt-1">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => navigate(-1)} className="p-1 text-ink" aria-label="Back">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-lg font-bold text-ink">About</h1>
      </div>
      <p className="mt-3 font-display text-lg leading-snug text-ink">
        The little details behind every gift.
      </p>
      <p className="mt-1 text-sm leading-6 text-muted">
        How an order is placed, paid for, and delivered. Still wondering? Write to{" "}
        <a href="mailto:manihameeral@gmail.com" className="font-medium text-primary">
          manihameeral@gmail.com
        </a>.
      </p>

      {FAQ_DATA.map((section) => (
        <section key={section.category} className="mt-8">
          <div className="mb-1 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary">
              <section.icon size={18} />
            </span>
            <h2 className="text-[11px] font-semibold tracking-[0.16em] text-muted uppercase">
              {section.category}
            </h2>
          </div>
          {section.items.map((item) => (
            <FAQItem key={item.q} {...item} />
          ))}
        </section>
      ))}
    </div>
  );
}