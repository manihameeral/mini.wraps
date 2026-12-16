import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const SECTIONS = [
  {
    title: "Who we are",
    body: "mini.wraps is a gift boutique operated by Maniha Meeral. This policy describes the personal information we handle when you use this website, create an account, place an order, subscribe to offers, use WrapWise, or use Ask mini.wraps.",
  },
  {
    title: "What we collect",
    body: "When you create an account, we store your name, email address, and a protected hash of your password on the shop server. If you sign in with Google, we receive the name and email address Google shares with us. We do not receive your Google password. At checkout we collect the name, email, phone number, city, postal code, and delivery address, together with your items, message, and any photos you attach for printing. Those delivery details are kept in this browser only if you tick the choice to save them for next time. If you join the offer list, we collect the email address you enter.",
  },
  {
    title: "Where it is kept",
    body: "Your account and orders are stored for mini.wraps on the shop server. Your cart, wishlist, saved delivery details, and theme choice stay in this browser. Clearing this site’s data removes what is kept on that device, not the account or orders already placed. An email address you subscribe with is also sent to mini.wraps so we can send coupon codes and offers. We use Resend to deliver those emails.",
  },
  {
    title: "How we use it",
    body: "We use this information to sign you in, take and show your orders, remember your cart, deliver the gift to the address you gave, and, if you subscribed, email you when a coupon code or offer is added or updated. We do not sell your personal information, and we do not use it for third-party advertising.",
  },
  {
    title: "WrapWise",
    body: "If you use WrapWise, your quiz answers (who the gift is for, gender, occasion, personality, and budget) are sent to our site and may be processed by Google Gemini to produce a gift idea. If that service is unavailable, the suggestion is chosen on your device. We do not use quiz answers for advertising.",
  },
  {
    title: "Ask mini.wraps",
    body: "If you use the shop chat, your question and the recent messages in that chat are sent to our site. To answer, we include shop prices, offers, and, when you are signed in, the status of your own orders. That text may be processed by Google Gemini. We do not send your phone number, delivery address, or payment screenshot. We do not use these questions for advertising. If Gemini is unavailable, the answer is written from the shop data on our site.",
  },
  {
    title: "Payments",
    body: "Checkout offers JazzCash, Sadapay, and Cash on Delivery. mini.wraps does not collect or store card numbers, wallet PINs, or payment-account passwords. If you pay by JazzCash or Sadapay, the screenshot you attach is emailed to mini.wraps so the payment can be confirmed. For Cash on Delivery, we record the method and the amount due.",
  },
  {
    title: "How long we keep it",
    body: "Information stored in your browser remains until you delete it or clear this site’s data. We keep a subscribed email address until you ask us to remove it.",
  },
  {
    title: "Your requests",
    body: "You may ask what subscriber information we hold, or ask us to delete it, by emailing manihameeral@gmail.com. Account and order records stored on your device can be removed by clearing this site’s data in your browser.",
  },
  {
    title: "Contact",
    body: "Questions about this policy can be sent to manihameeral@gmail.com or to Instagram @mini.wraps.",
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
        Last updated December 2026. This policy explains how mini.wraps collects, uses, and stores personal information.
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
