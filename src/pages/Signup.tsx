import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { GoogleAuthButton } from "../components/GoogleAuthButton";
import { AuthDivider, AuthError, AuthField, AuthPassword, AuthScreen, AuthSubmit, AuthSwitch } from "../components/AuthScreen";
import { useAuth } from "../context/AuthContext";

export default function SignupPage() {
  const { user, signup } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const err = await signup(name.trim(), email.trim(), password);
    setBusy(false);
    if (err) setError(err);
  }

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
      subtitle="Create an account with your name, email, and a password, or continue with Google."
    >
      <form onSubmit={(event) => void onSubmit(event)}>
        <AuthError message={error} />
        <AuthField
          label="Name"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
        <AuthField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <AuthPassword
          label="Password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={6}
          required
        />
        <AuthSubmit disabled={busy}>{busy ? "Creating account..." : "Create account"}</AuthSubmit>
      </form>
      <AuthDivider />
      <GoogleAuthButton onError={setError} disabled={busy} />
      <AuthSwitch>
        Already with us?{" "}
        <Link to="/login" state={location.state} className="font-semibold text-ink underline-offset-4 hover:underline">
          Sign in
        </Link>
      </AuthSwitch>
    </AuthScreen>
  );
}
