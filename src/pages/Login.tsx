import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { GoogleAuthButton } from "../components/GoogleAuthButton";
import { AuthDivider, AuthError, AuthField, AuthPassword, AuthScreen, AuthSubmit, AuthSwitch } from "../components/AuthScreen";
import { EMAIL_CODE_NEEDED, useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { user, login, confirmEmail } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const err = needsCode ? await confirmEmail(email.trim(), code.trim()) : await login(email.trim(), password);
    setBusy(false);
    if (err === EMAIL_CODE_NEEDED) {
      setNeedsCode(true);
      return;
    }
    if (err) setError(err);
  }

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
      subtitle="Sign in with your email and password, or continue with Google."
    >
      <form onSubmit={(event) => void onSubmit(event)}>
        <AuthError message={error} />
        <AuthField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        {needsCode ? (
          <AuthField
            label="Email code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            required
          />
        ) : (
          <AuthPassword
            label="Password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        )}
        <AuthSubmit disabled={busy}>{busy ? "Signing in..." : needsCode ? "Confirm code" : "Sign in"}</AuthSubmit>
      </form>
      <AuthDivider />
      <GoogleAuthButton onError={setError} disabled={busy} />
      <AuthSwitch>
        New here?{" "}
        <Link to="/signup" state={location.state} className="font-semibold text-ink underline-offset-4 hover:underline">
          Create an account
        </Link>
      </AuthSwitch>
    </AuthScreen>
  );
}
