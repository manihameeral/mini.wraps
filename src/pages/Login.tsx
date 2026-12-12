import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { GoogleAuthButton } from "../components/GoogleAuthButton";
import {
  AuthDivider,
  AuthError,
  AuthField,
  AuthPassword,
  AuthScreen,
  AuthSubmit,
  AuthSwitch,
} from "../components/AuthScreen";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { user, login } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }
    setLoading(true);
    setError(null);
    const err = await login(email.trim(), password);
    setLoading(false);
    if (err) setError(err);
  };

  return (
    <AuthScreen
      title={
        <>
          Welcome{" "}
          <span className="relative inline-block">
            back
            <span className="absolute right-0 -bottom-1 left-0 h-[3px] rounded-full bg-accent" />
          </span>
        </>
      }
      subtitle={
        from === "/checkout"
          ? "Sign in to place your order. Your cart will be waiting."
          : "Use the email and password from when you joined."
      }
    >
      <form onSubmit={handleSubmit}>
        <GoogleAuthButton onError={setError} disabled={loading} />
        <div className="mt-3">
          <AuthError message={error} />
        </div>
        <AuthDivider />
        <AuthField
          label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          type="email"
          name="email"
          autoComplete="email"
        />
        <AuthPassword
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Your password"
          name="password"
          autoComplete="current-password"
        />
        <AuthSubmit disabled={loading}>{loading ? "Signing in..." : "Sign in"}</AuthSubmit>
        <AuthSwitch>
          New here?{" "}
          <Link to="/signup" state={location.state} className="font-semibold text-ink underline-offset-4 hover:underline">
            Create an account
          </Link>
        </AuthSwitch>
      </form>
    </AuthScreen>
  );
}
