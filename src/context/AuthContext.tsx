import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { readJson, removeKey, writeJson } from "../lib/storage";

const USERS_KEY = "@gift_shop_users";
const SESSION_KEY = "@gift_shop_session";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  password: string;
  avatarUri?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  signup: (name: string, email: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<string | null>;
  updateAvatar: (uri: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getUsers(): AuthUser[] {
  return readJson<AuthUser[]>(USERS_KEY, []);
}

function saveUsers(users: AuthUser[]) {
  writeJson(USERS_KEY, users);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const session = readJson<AuthUser | null>(SESSION_KEY, null);
    setUser(session);
    setLoading(false);
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      loading,
      login: async (email, password) => {
        const found = getUsers().find(
          (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password,
        );
        if (!found) return "Invalid email or password.";
        writeJson(SESSION_KEY, found);
        setUser(found);
        return null;
      },
      signup: async (name, email, password) => {
        const users = getUsers();
        if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
          return "An account with this email already exists.";
        }
        const newUser: AuthUser = {
          id: `user-${Date.now()}`,
          name,
          email,
          password,
        };
        saveUsers([...users, newUser]);
        writeJson(SESSION_KEY, newUser);
        setUser(newUser);
        return null;
      },
      logout: async () => {
        removeKey(SESSION_KEY);
        setUser(null);
      },
      changePassword: async (currentPassword, newPassword) => {
        if (!user) return "Not logged in.";
        if (user.password !== currentPassword) return "Current password is incorrect.";
        const updatedUser = { ...user, password: newPassword };
        saveUsers(getUsers().map((u) => (u.id === user.id ? updatedUser : u)));
        writeJson(SESSION_KEY, updatedUser);
        setUser(updatedUser);
        return null;
      },
      updateAvatar: async (uri) => {
        if (!user) return;
        const updatedUser = { ...user, avatarUri: uri };
        saveUsers(getUsers().map((u) => (u.id === user.id ? updatedUser : u)));
        writeJson(SESSION_KEY, updatedUser);
        setUser(updatedUser);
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
