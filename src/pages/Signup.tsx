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

export default function SignupPage() {
  const { user, signup } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setError("Please fill in all fields.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    setError(null);
    const err = await signup(name.trim(), email.trim(), password);
    setLoading(false);
    if (err) setError(err);
  };

  return (
    <AuthScreen
      title={
        <>
          Join{" "}
          <span className="relative inline-block">
            mini.wraps
            <span className="absolute right-0 -bottom-1 left-0 h-[3px] rounded-full bg-accent" />
          </span>
        </>
      }
      subtitle={
        from === "/checkout"
          ? "Create an account to place your order. Your cart will be waiting."
          : "Your account is kept with mini.wraps, so you can sign in again."
      }
    >
      <form onSubmit={handleSubmit}>
        <GoogleAuthButton onError={setError} disabled={loading} />
        <div className="mt-3">
          <AuthError message={error} />
        </div>
        <AuthDivider />
        <AuthField
          label="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          name="name"
          autoComplete="name"
        />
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
          placeholder="At least 6 characters"
          name="password"
          autoComplete="new-password"
        />
        <AuthSubmit disabled={loading}>{loading ? "Creating..." : "Create account"}</AuthSubmit>
        <AuthSwitch>
          Already with us?{" "}
          <Link to="/login" state={location.state} className="font-semibold text-ink underline-offset-4 hover:underline">
            Sign in
          </Link>
        </AuthSwitch>
      </form>
    </AuthScreen>
  );
}
