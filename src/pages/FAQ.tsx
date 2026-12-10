import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronDown, ChevronUp, HelpCircle } from "lucide-react";
import { SHIPPING } from "../data/products";
import { formatRs } from "../lib/cn";

type Item = { id?: string; q: string; a?: string; points?: string[] };
type Section = { category: string; items: Item[] };

const FAQ_DATA: Section[] = [
  {
    category: "Orders",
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
        a: "Standard delivery takes 4-5 business days within the city. Same-day delivery may be available on request. Contact us directly.",
      },
      {
        q: "Can I cancel or modify my order?",
        a: "Contact us immediately at manihameeral@gmail.com if you need to cancel or change an order. Available hours are 10 AM to 10 PM.",
      },
    ],
  },
  {
    category: "WrapWise AI",
    items: [
      {
        q: "What is WrapWise AI?",
        a: "WrapWise is our smart gifting assistant. Answer a 5-step quiz about the recipient, gender, occasion, personality, and budget, and WrapWise invents gift ideas that fit, not only items already listed in the shop.",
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
    category: "Gifts & Customization",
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
    category: "Contact & Support",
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
    items: [
      {
        id: "terms",
        q: "Terms of service",
        points: [
          "Every gift is handmade to order, so colours and designs may vary slightly from the pictures.",
          "Customized gifts are made from the details you give us. Please check them before you place your order.",
          "For Cash on Delivery orders, 50% is paid in advance via JazzCash or Sadapay, and the balance on delivery.",
          "To cancel or change an order, contact us as soon as possible. Available hours are 10 AM to 10 PM.",
          "Cakes need at least 3 days notice, and custom hamper deals at least 1 week.",
        ],
      },
      {
        id: "privacy",
        q: "Privacy policy",
        points: [
          "We collect your name, email, phone number and delivery address to process your orders.",
          "If you subscribe to offers, we use your email address to send them to you.",
          "We do not store any card or account details on our servers.",
          "We do not sell your details.",
        ],
      },
      {
        id: "shipping",
        q: "Shipping policy",
        points: [
          `Shipping is a flat rate of ${formatRs(SHIPPING)} per order.`,
          "Standard delivery takes 4-5 business days within the city. Same-day delivery may be available on request.",
          "If your gift arrives damaged, you can return it within 7 days of delivery. Please send us photos and we will arrange a replacement or refund.",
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
    <div
      ref={ref}
      id={id}
      className="mb-2 scroll-mt-24 rounded-xl border border-border bg-surface"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 p-3.5 text-left"
      >
        <span className="flex-1 text-sm font-semibold leading-5 text-ink">{q}</span>
        {open ? (
          <ChevronUp size={16} className="text-gold" />
        ) : (
          <ChevronDown size={16} className="text-gold" />
        )}
      </button>
      {open && (
        <div className="px-3.5 pb-3.5">
          {a && <p className="text-[13px] leading-[21px] text-ink">{a}</p>}
          {points && (
            <ul className="space-y-2">
              {points.map((pt) => (
                <li key={pt} className="flex items-start gap-2.5 text-[13px] leading-5 text-ink">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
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
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex items-center gap-3">
        <button type="button" onClick={() => navigate(-1)} className="rounded-lg p-2 hover:bg-secondary">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-bold text-ink">Q & A</h1>
      </div>

      <div className="mb-7 flex items-start gap-3 rounded-[14px] border border-primary/30 bg-primary/10 p-3.5">
        <HelpCircle size={22} className="mt-0.5 text-gold" />
        <p className="text-[13px] leading-5 text-ink">
          Have a question? Find answers below or reach us anytime at manihameeral@gmail.com
        </p>
      </div>

      {FAQ_DATA.map((section) => (
        <div key={section.category} className="mb-6">
          <div className="mb-2.5 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            <h2 className="text-[13px] font-bold tracking-wide text-primary uppercase">
              {section.category}
            </h2>
          </div>
          {section.items.map((item) => (
            <FAQItem key={item.q} {...item} />
          ))}
        </div>
      ))}
    </div>
  );
}