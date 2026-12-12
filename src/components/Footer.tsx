import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CATEGORIES } from "../data/products";
import { saveSubscriber } from "../lib/subscribers";

const INSTAGRAM = "https://www.instagram.com/mini.wraps/";

const HELP_LINKS = [
  { label: "FAQs", to: "/faq" },
  { label: "WrapWise AI", to: "/ai" },
  { label: "Customize a gift", to: "/customize" },
  { label: "Shipping & returns", to: "/faq#shipping" },
];

const POLICY_LINKS = [
  { label: "Terms of service", to: "/faq#terms" },
  { label: "Privacy policy", to: "/faq#privacy" },
  { label: "Shipping policy", to: "/faq#shipping" },
];

const linkCls =
  "inline-block text-sm text-white/65 transition duration-200 hover:translate-x-0.5 hover:text-white";

export function StayInTheKnow({ centered = false }: { centered?: boolean }) {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  async function subscribe(e: FormEvent) {
    e.preventDefault();
    if (!saveSubscriber(email)) return;
    const address = email.trim();
    try {
      await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: address }),
      });
    } catch {
      // The address is still kept on this device if the request cannot be sent.
    }
    setDone(true);
    setEmail("");
  }

  return (
    <div className={centered ? "mx-auto max-w-md text-center" : undefined}>
      <p className="text-sm text-white/70">Stay in the know</p>
      <h3 className={`mt-1 text-2xl leading-tight font-semibold ${centered ? "" : "max-w-sm"}`}>
        To receive exclusive offers
      </h3>
      <p className={`mt-2 text-[13px] text-white/60 ${centered ? "" : "max-w-sm"}`}>
        Be the first to know about new collections and exclusive offers.
      </p>

      {done ? (
        <p className="mt-4 text-sm font-semibold">Thank you for subscribing.</p>
      ) : (
        <form
          onSubmit={subscribe}
          className={`mt-4 flex max-w-md flex-col gap-2 rounded-3xl border border-white/25 p-1 transition focus-within:border-white/60 min-[420px]:flex-row min-[420px]:items-center min-[420px]:rounded-full ${centered ? "mx-auto" : ""}`}
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            className="min-w-0 w-full flex-1 bg-transparent px-4 py-2.5 text-sm text-white outline-none placeholder:text-white/45 min-[420px]:py-0"
          />
          <button
            type="submit"
            className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 min-[420px]:py-2"
          >
            Subscribe
          </button>
        </form>
      )}
    </div>
  );
}

export function Footer({ onBrand }: { onBrand?: () => void }) {
  const brand = (
    <>
      <img src="/images/logo.png" alt="" className="h-9 w-9 rounded-lg object-cover" />
      <span className="text-3xl font-bold tracking-tight">mini.wraps</span>
    </>
  );

  return (
    <footer className="mt-0 bg-footer pb-24 font-display text-white md:mt-12 md:pb-6">
      <div className="mx-auto max-w-7xl px-5 pt-9 sm:px-8 lg:px-12">
        <div className="grid gap-9 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
          {/* left: brand, shop, help */}
          <div>
            {onBrand ? (
              <button type="button" onClick={onBrand} className="inline-flex items-center gap-2.5 text-left">
                {brand}
              </button>
            ) : (
              <Link to="/" className="inline-flex items-center gap-2.5">
                {brand}
              </Link>
            )}

            <div className="mt-6 grid grid-cols-2 gap-6 sm:max-w-lg sm:grid-cols-[1.5fr_1fr]">
              <nav aria-label="Shop">
                <h3 className="text-base font-semibold">Shop</h3>
                <ul className="mt-3 sm:columns-2 sm:gap-x-6">
                  <li className="mb-2 break-inside-avoid">
                    <Link to="/shop" className={linkCls}>
                      All products
                    </Link>
                  </li>
                  {CATEGORIES.map((c) => (
                    <li key={c} className="mb-2 break-inside-avoid">
                      <Link to={`/shop?category=${encodeURIComponent(c)}`} className={linkCls}>
                        {c}
                      </Link>
                    </li>
                  ))}
                  <li className="mb-2 break-inside-avoid">
                    <Link to="/shop?category=Deals" className={linkCls}>
                      Deals
                    </Link>
                  </li>
                </ul>
              </nav>

              <nav aria-label="Help">
                <h3 className="text-base font-semibold">Help</h3>
                <ul className="mt-3">
                  {HELP_LINKS.map((l) => (
                    <li key={l.label} className="mb-2">
                      <Link to={l.to} className={linkCls}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                  <li className="mb-2">
                    
                  </li>
                </ul>
              </nav>
            </div>
          </div>

          {/* right: instagram and offers */}
          <div>
            <div className="flex lg:justify-end">
              <a
                href={INSTAGRAM}
                target="_blank"
                rel="noreferrer"
                aria-label="mini.wraps on Instagram"
                className="group inline-flex items-center gap-2.5"
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className="text-white/85 transition-colors duration-200 group-hover:text-accent"
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="2" />
                  <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                </svg>
                <span className="text-sm font-medium text-white/85">mini.wraps</span>
              </a>
            </div>
            <div className="mt-6 lg:mt-5">
              <StayInTheKnow />
            </div>
          </div>
        </div>

        {/* bottom: copyright and policies, centred */}
        <div className="mt-8 border-t border-white/10 pt-4 text-center">
          <p className="text-xs text-white/60">
            © {new Date().getFullYear()} mini.wraps. All rights reserved.
          </p>
          <p className="mt-1.5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs">
            {POLICY_LINKS.map((l) => (
              <Link key={l.label} to={l.to} className="text-white/60 transition hover:text-white">
                {l.label}
              </Link>
            ))}
          </p>
        </div>
      </div>
    </footer>
  );
}