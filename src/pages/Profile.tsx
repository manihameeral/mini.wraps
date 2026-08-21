import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Camera,
  ChevronRight,
  HelpCircle,
  Heart,
  Lock,
  LogOut,
  Mail,
  Moon,
  Package,
  Sun,
  Zap,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { getOrders } from "../lib/orders";
import { formatRs } from "../lib/cn";
import { REWARD_THRESHOLD } from "../lib/rewards";
import type { LucideIcon } from "lucide-react";

export default function ProfilePage() {
  const { user, logout, updateAvatar } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [orderCount, setOrderCount] = useState(0);
  const [spent, setSpent] = useState(0);

  useEffect(() => {
    if (!user?.email) return;
    const list = getOrders(user.email);
    setOrderCount(list.length);
    setSpent(list.reduce((sum, order) => sum + order.total, 0));
  }, [user?.email]);

  const handlePickAvatar = async (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === "string") await updateAvatar(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const rewardReady = spent >= REWARD_THRESHOLD;

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to sign out?")) await logout();
  };

  const MenuItem = ({
    icon: Icon,
    label,
    onPress,
    danger,
  }: {
    icon: LucideIcon;
    label: string;
    onPress: () => void;
    danger?: boolean;
  }) => (
    <button
      type="button"
      onClick={onPress}
      className="flex w-full items-center gap-3.5 border-b border-border p-4 last:border-b-0"
    >
      <span
        className={`flex h-[34px] w-[34px] items-center justify-center rounded-[10px] ${
          danger ? "bg-danger/10 text-danger" : "bg-primary/10 text-primary"
        }`}
      >
        <Icon size={16} />
      </span>
      <span className={`flex-1 text-left text-sm font-medium ${danger ? "text-danger" : "text-ink"}`}>
        {label}
      </span>
      <ChevronRight size={16} className="text-muted" />
    </button>
  );

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6 flex flex-col items-center">
        <button type="button" onClick={() => fileRef.current?.click()} className="relative mb-2">
          {user?.avatarUri ? (
            <img
              src={user.avatarUri}
              alt=""
              className="h-[90px] w-[90px] rounded-full border-[3px] border-primary object-cover"
            />
          ) : (
            <div className="flex h-[90px] w-[90px] items-center justify-center rounded-full border-[3px] border-primary bg-primary text-[34px] font-bold text-gold">
              {user?.name?.charAt(0).toUpperCase() ?? "?"}
            </div>
          )}
          <span className="absolute right-0 bottom-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-cream bg-primary text-white">
            <Camera size={13} />
          </span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handlePickAvatar(e.target.files?.[0])}
        />
        <p className="mb-2.5 text-[11px] text-muted">Tap to change photo</p>
        <h1 className="mb-1 text-[22px] font-bold text-ink">{user?.name}</h1>
        <p className="text-sm text-muted">{user?.email}</p>
      </div>

      <div className="mb-6 flex rounded-2xl border border-border bg-surface p-4">
        <div className="flex-1 text-center">
          <p className="text-lg font-bold text-primary">{orderCount}</p>
          <p className="text-xs text-muted">Orders</p>
        </div>
        <div className="w-px bg-border" />
        <div className="flex-1 text-center">
          <p className="text-lg font-bold text-primary">
            {formatRs(spent)}
          </p>
          <p className="text-xs text-muted">Spent</p>
        </div>
        <div className="w-px bg-border" />
        <div className="flex-1 text-center">
          <p className="text-lg font-bold text-gold">
            {rewardReady ? "10% off" : "Order 5k+"}
          </p>
          <p className="text-xs text-muted">
            {rewardReady ? "On orders" : "To unlock"}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex w-full items-center gap-3.5 border-b border-border p-4"
        >
          <span className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-primary/10 text-primary">
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </span>
          <span className="flex-1 text-left text-sm font-medium text-ink">
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </span>
          <span className="text-xs font-medium text-muted">
            {theme === "dark" ? "On" : "Off"}
          </span>
        </button>
        <MenuItem icon={Package} label="Orders" onPress={() => navigate("/orders")} />
        <MenuItem icon={Heart} label="Wishlist" onPress={() => navigate("/wishlist")} />
        <MenuItem icon={HelpCircle} label="Q & A" onPress={() => navigate("/faq")} />
        <MenuItem icon={Lock} label="Change Password" onPress={() => navigate("/change-password")} />
        <MenuItem icon={Mail} label="Contact Us" onPress={() => navigate("/contact")} />
        <MenuItem icon={Zap} label="WrapWise AI" onPress={() => navigate("/ai-guide")} />
        <MenuItem icon={LogOut} label="Sign Out" onPress={handleLogout} danger />
      </div>
    </div>
  );
}
