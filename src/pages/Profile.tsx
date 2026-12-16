import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, Heart, HelpCircle, LogOut, Mail, Moon, Package, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useWishlist } from "../context/WishlistContext";
import { fetchOrders } from "../lib/orders";

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { ids: savedIds } = useWishlist();
  const navigate = useNavigate();
  const [orderCount, setOrderCount] = useState(0);

  useEffect(() => {
    if (!user?.email) return;
    let cancelled = false;
    fetchOrders().then((orders) => {
      if (!cancelled) setOrderCount(orders.length);
    });
    return () => {
      cancelled = true;
    };
  }, [user?.email]);

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to sign out?")) await logout();
  };

  const orderLabel = orderCount === 1 ? "1 order placed" : `${orderCount} orders placed`;
  const savedLabel = savedIds.length === 1 ? "1 gift saved" : `${savedIds.length} gifts saved`;

  return (
    <div className="mx-auto max-w-lg pt-2">
      <button
        type="button"
        onClick={() => navigate("/profile/details")}
        className="flex w-full items-center gap-4 py-2 text-left"
      >
        <Avatar name={user?.name} src={user?.avatarUri} size="lg" />
        <span className="min-w-0">
          <span className="block font-display text-[26px] leading-tight font-bold text-ink">Account Centre</span>
          <span className="mt-1 block truncate text-[15px] font-medium text-ink">{user?.name}</span>
        </span>
      </button>

      <Section title="Your account">
        <Row
          icon={UserRound}
          label="Personal details"
          hint="Profile picture, email, and password"
          onPress={() => navigate("/profile/details")}
        />
        <button
          type="button"
          role="switch"
          aria-checked={theme === "dark"}
          onClick={toggleTheme}
          className="flex w-full items-center gap-3.5 rounded-2xl px-1 py-3 text-left transition hover:bg-secondary/80"
        >
          <IconBubble icon={Moon} />
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium text-ink">Dark mode</span>
            <span className="mt-0.5 block text-[13px] text-muted">
              {theme === "dark" ? "On for this shop" : "Off for this shop"}
            </span>
          </span>
          <span
            className={`relative h-7 w-12 shrink-0 rounded-full transition ${
              theme === "dark" ? "bg-[#7b35a8]" : "bg-ink/20"
            }`}
          >
            <span
              className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition ${
                theme === "dark" ? "left-[22px]" : "left-0.5"
              }`}
            />
          </span>
        </button>
        <Row icon={Package} label="Orders" hint={orderLabel} onPress={() => navigate("/orders")} />
        <Row icon={Heart} label="Wishlist" hint={savedLabel} onPress={() => navigate("/wishlist")} />
      </Section>

      <Section title="More">
        <Row
          icon={HelpCircle}
          label="About"
          hint="Questions and policies"
          onPress={() => navigate("/faq")}
        />
        <Row icon={Mail} label="Contact Us" hint="Write to mini.wraps" onPress={() => navigate("/contact")} />
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3.5 rounded-2xl px-1 py-3 text-left transition hover:bg-danger/10"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger">
            <LogOut size={18} />
          </span>
          <span className="text-[15px] font-medium text-danger">Sign out</span>
        </button>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="mb-1 px-1 text-[11px] font-semibold tracking-[0.16em] text-muted uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Avatar({ name, src, size }: { name?: string; src?: string; size: "lg" | "xl" }) {
  const box = size === "xl" ? "h-28 w-28 text-4xl" : "h-[72px] w-[72px] text-2xl";
  if (src) {
    return <img src={src} alt="" className={`${box} shrink-0 rounded-full object-cover`} />;
  }
  return (
    <span className={`flex ${box} shrink-0 items-center justify-center rounded-full bg-primary font-bold text-white`}>
      {name?.charAt(0).toUpperCase() ?? "?"}
    </span>
  );
}

function IconBubble({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
      <Icon size={18} />
    </span>
  );
}

function Row({
  icon,
  label,
  hint,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  hint: string;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="flex w-full items-center gap-3.5 rounded-2xl px-1 py-3 text-left transition hover:bg-secondary/80"
    >
      <IconBubble icon={icon} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium text-ink">{label}</span>
        <span className="mt-0.5 block truncate text-[13px] text-muted">{hint}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-muted" />
    </button>
  );
}
