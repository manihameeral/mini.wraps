import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function SignupPage() {
  const { user, signup } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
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
    <div className="flex min-h-svh items-center justify-center bg-cream px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl border border-border bg-surface p-8 shadow-[0_12px_40px_rgba(123,53,168,0.08)]"
      >
        <img
          src="/images/logo.png"
          alt="mini.wraps"
          className="mb-8 h-[72px] w-[72px] rounded-2xl object-cover"
        />
        <p className="mb-2 text-[13px] font-bold tracking-[0.2em] text-gold uppercase">mini.wraps</p>
        <h1 className="mb-2 text-3xl font-bold text-ink">Create account</h1>
        <p className="mb-8 text-[15px] text-muted">
          {from === "/checkout" ? "Create an account to place your order" : "Join us and discover the art of gifting"}
        </p>

        <label className="mb-2 block text-[13px] font-medium text-ink">Full Name</label>
        <input
          className="mb-4 w-full rounded-xl border-[1.5px] border-border bg-surface px-4 py-3.5 text-[15px] outline-none focus:border-primary"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your full name"
          autoComplete="name"
        />

        <label className="mb-2 block text-[13px] font-medium text-ink">Email address</label>
        <input
          className="mb-4 w-full rounded-xl border-[1.5px] border-border bg-surface px-4 py-3.5 text-[15px] outline-none focus:border-primary"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          type="email"
          autoComplete="email"
        />

        <label className="mb-2 block text-[13px] font-medium text-ink">Password</label>
        <div className="mb-4 flex items-center rounded-xl border-[1.5px] border-border bg-surface px-4 focus-within:border-primary">
          <input
            className="w-full py-3.5 text-[15px] outline-none"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            type={show ? "text" : "password"}
            autoComplete="new-password"
          />
          <button type="button" onClick={() => setShow((v) => !v)} className="text-muted">
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {error && (
          <p className="mb-4 rounded-lg bg-[#FFF0EE] p-3 text-[13px] text-danger">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mb-6 w-full rounded-xl bg-primary py-4 text-base font-bold text-white disabled:opacity-70"
        >
          {loading ? "Creating..." : "Create Account"}
        </button>

        <p className="text-center text-sm text-muted">
          Already have an account?{" "}
          <Link to="/login" state={location.state} className="font-semibold text-primary">
            Sign In
          </Link>
        </p>
      </form>
    </div>
  );
}
