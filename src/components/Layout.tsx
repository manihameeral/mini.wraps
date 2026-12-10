import { ScrollToTop } from "./ScrollToTop";
import { Footer } from "./Footer";
import { SmoothScroll } from "./SmoothScroll";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Home, ShoppingBag, ShoppingCart, Sparkles, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { cn } from "../lib/cn";

const NAV = [
  { to: "/", label: "Home", end: true },
  { to: "/shop", label: "Shop" },
  { to: "/customize", label: "Customize" },
];

const MOBILE = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/shop", label: "Shop", icon: ShoppingBag },
  { to: "/customize", label: "Customize", icon: Sparkles },
  { to: "/cart", label: "Cart", icon: ShoppingCart },
  { to: "/profile", label: "Profile", icon: User },
];
const ANNOUNCEMENT_PAGES = ["/", "/shop", "/customize"];
const ANNOUNCEMENTS = [
  "Free shipping on all orders above Rs. 10,000",
  "Unbox Moments that Matter",
];
export function Layout() {
  const { pathname } = useLocation();
const showAnnouncement = ANNOUNCEMENT_PAGES.includes(pathname);
const [msgIndex, setMsgIndex] = useState(0);

useEffect(() => {
  const timer = setInterval(() => {
    setMsgIndex((i) => (i + 1) % ANNOUNCEMENTS.length);
  }, 3000);
  return () => clearInterval(timer);
}, []);
  const { user } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  return (
    <div className="min-h-svh bg-cream">
  <SmoothScroll />
  <ScrollToTop />
  <div className="flex min-h-svh w-full flex-col bg-cream">
 {showAnnouncement && (
  <div className="overflow-hidden bg-primary px-4 py-2 text-center text-[12px] font-medium tracking-wide text-white">
    <p key={msgIndex} className="animate-[fadeSlide_0.5s_ease-out]">
      {ANNOUNCEMENTS[msgIndex]}
    </p>
  </div>
)}
<header className="sticky top-0 z-40 bg-cream">
  
          <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-12">
            <button type="button" onClick={() => navigate("/")} className="flex items-center gap-2.5">
              <img src="/images/logo.png" alt="" className="h-9 w-9 rounded-xl object-cover" />
              <span className="font-display text-[17px] font-semibold tracking-tight text-ink">
                mini.wraps
              </span>
            </button>

            <nav className="hidden items-center gap-1 md:flex">
              {NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      "rounded-full px-3.5 py-2 text-sm font-medium transition",
                      isActive ? "text-ink" : "text-muted hover:text-ink",
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-3">
              <NavLink
                to="/cart"
                aria-label="Cart"
                className="relative flex h-10 w-10 items-center justify-center text-ink transition hover:text-accent"
              >
                <ShoppingCart size={20} />
                {itemCount > 0 && (
                  <span className="absolute -top-1 -right-1 inline-flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                    {itemCount > 9 ? "9+" : itemCount}
                  </span>
                )}
              </NavLink>

              <button
  type="button"
  onClick={() =>
    user ? navigate("/profile") : navigate("/login", { state: { from: "/profile" } })
  }
  className="flex h-10 w-10 items-center justify-center text-ink transition hover:text-accent"
  aria-label="Profile"
>
  {user?.avatarUri ? (
    <img src={user.avatarUri} alt="" className="h-8 w-8 rounded-full object-cover" />
  ) : (
    <User size={24} />
  )}
</button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-5 py-2 pb-8 sm:px-8 md:pb-10 lg:px-12">
          <Outlet />
        </main>
        {pathname === "/" && <Footer />}
      </div>

      <nav className="fixed right-3 bottom-3 left-3 z-40 rounded-2xl border border-border bg-surface/95 shadow-lg backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {MOBILE.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium",
                    isActive ? "text-accent" : "text-muted",
                  )
                }
              >
                <span className="relative">
                  <Icon size={18} />
                  {item.to === "/cart" && itemCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-4 rounded-full bg-accent px-1 text-center text-[9px] font-bold text-white">
                      {itemCount > 9 ? "9+" : itemCount}
                    </span>
                  )}
                </span>
                {item.label}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}