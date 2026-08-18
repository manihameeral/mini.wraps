import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Home,
  ShoppingBag,
  Sparkles,
  ShoppingCart,
  User,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { cn } from "../lib/cn";

const NAV = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/shop", label: "Shop", icon: ShoppingBag },
  { to: "/customize", label: "Customize", icon: Sparkles },
  { to: "/cart", label: "Cart", icon: ShoppingCart },
  { to: "/profile", label: "Profile", icon: User },
];

export function Layout() {
  const { user } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const firstName = user?.name?.split(" ")[0] ?? "there";

  return (
    <div className="min-h-svh bg-cream">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[90rem] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex items-center gap-3"
          >
            <img
              src="/images/logo.png"
              alt="mini.wraps"
              className="h-10 w-10 rounded-xl object-cover"
            />
            <span className="text-sm font-bold text-ink">mini.wraps</span>
          </button>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "relative rounded-full px-4 py-2 text-sm font-medium transition",
                    isActive ? "bg-primary text-white" : "text-muted hover:bg-secondary hover:text-ink",
                  )
                }
              >
                {item.label}
                {item.to === "/cart" && itemCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 rounded-full bg-gold px-1 text-center text-[10px] font-bold text-ink">
                    {itemCount > 9 ? "9+" : itemCount}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/profile")}
              className="hidden h-10 w-10 overflow-hidden rounded-full border-2 border-primary md:block"
            >
              {user?.avatarUri ? (
                <img src={user.avatarUri} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-primary text-sm font-bold text-gold">
                  {firstName.charAt(0).toUpperCase()}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[90rem] px-4 py-6 pb-24 sm:px-6 md:pb-10 lg:px-10">
        <Outlet />
      </main>

      <nav className="fixed right-0 bottom-0 left-0 z-40 border-t border-border bg-surface/95 backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "relative flex flex-col items-center gap-1 py-3 text-[11px] font-medium",
                    isActive ? "text-primary" : "text-muted",
                  )
                }
              >
                <span className="relative">
                  <Icon size={20} />
                  {item.to === "/cart" && itemCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-4 rounded-full bg-gold px-1 text-center text-[9px] font-bold text-ink">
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
