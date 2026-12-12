import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { clearAuthToken, saveAuthToken, shopFetch } from "../lib/shopApi";
import { migrateLocalOrders } from "../lib/orders";
import { readJson, removeKey } from "../lib/storage";

const SESSION_KEY = "@gift_shop_session";

export type Role = "customer" | "admin";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  hasPassword: boolean;
  provider?: "password" | "google";
  avatarUri?: string;
}

export interface GoogleProfile {
  sub: string;
  email: string;
  name?: string;
  picture?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  signup: (name: string, email: string, password: string) => Promise<string | null>;
  loginWithGoogle: (profile: GoogleProfile) => Promise<string | null>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<string | null>;
  updateAvatar: (uri: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function asUser(value: unknown): AuthUser | null {
  if (!value || typeof value !== "object") return null;
  const user = value as Partial<AuthUser>;
  if (!user.id || !user.email || !user.name) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role === "admin" ? "admin" : "customer",
    hasPassword: Boolean(user.hasPassword),
    provider: user.provider,
    avatarUri: user.avatarUri,
  };
}

async function acceptSession(data: Record<string, unknown>) {
  const user = asUser(data.user);
  const token = typeof data.token === "string" ? data.token : "";
  if (!user || !token) return null;
  saveAuthToken(token);
  await migrateLocalOrders(user.email);
  removeKey(SESSION_KEY);
  removeKey("@gift_shop_users");
  return user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const current = await shopFetch("me");
      if (!cancelled && current?.ok) {
        const next = asUser(current.data.user);
        if (next) {
          await migrateLocalOrders(next.email);
          removeKey(SESSION_KEY);
          setUser(next);
          setLoading(false);
          return;
        }
      }
      if (current && !current.ok) clearAuthToken();

      const old = readJson<(AuthUser & { password?: string }) | null>(SESSION_KEY, null);
      if (old?.email && old.password) {
        const logged = await shopFetch("login", { email: old.email, password: old.password });
        if (logged?.ok) {
          const next = await acceptSession(logged.data);
          if (!cancelled && next) setUser(next);
        } else if (logged && logged.status === 400) {
          const signed = await shopFetch("signup", {
            name: old.name,
            email: old.email,
            password: old.password,
          });
          if (signed?.ok) {
            const next = await acceptSession(signed.data);
            if (!cancelled && next) setUser(next);
          } else if (signed) {
            removeKey(SESSION_KEY);
          }
        }
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      loading,
      login: async (email, password) => {
        const result = await shopFetch("login", { email, password });
        if (!result) return "The shop could not be reached.";
        if (!result.ok) return String(result.data.error || "Invalid email or password.");
        const next = await acceptSession(result.data);
        if (!next) return "Could not sign in.";
        setUser(next);
        return null;
      },
      signup: async (name, email, password) => {
        const result = await shopFetch("signup", { name, email, password });
        if (!result) return "The shop could not be reached.";
        if (!result.ok) return String(result.data.error || "Could not create the account.");
        const next = await acceptSession(result.data);
        if (!next) return "Could not create the account.";
        setUser(next);
        return null;
      },
      loginWithGoogle: async (profile) => {
        const result = await shopFetch("google", {
          sub: profile.sub,
          email: profile.email,
          name: profile.name,
          picture: profile.picture,
        });
        if (!result) return "The shop could not be reached.";
        if (!result.ok) return String(result.data.error || "Could not sign in with Google.");
        const next = await acceptSession(result.data);
        if (!next) return "Could not sign in with Google.";
        setUser(next);
        return null;
      },
      logout: async () => {
        await shopFetch("logout", {});
        clearAuthToken();
        removeKey(SESSION_KEY);
        setUser(null);
      },
      changePassword: async (currentPassword, newPassword) => {
        const result = await shopFetch("password", { current: currentPassword, next: newPassword });
        if (!result) return "The shop could not be reached.";
        if (!result.ok) return String(result.data.error || "Could not update the password.");
        const next = asUser(result.data.user);
        if (next) setUser(next);
        return null;
      },
      updateAvatar: async (uri) => {
        const result = await shopFetch("avatar", { uri });
        if (!result?.ok) return;
        const next = asUser(result.data.user);
        if (next) setUser(next);
      },
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
