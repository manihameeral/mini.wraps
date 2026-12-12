import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const { user, changePassword } = useAuth();
  const { toast } = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = async () => {
    if (!current || !next || !confirm) {
      setError("Please fill in all fields.");
      return;
    }
    if (next !== confirm) {
      setError("New passwords do not match.");
      return;
    }
    if (next.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    setError(null);
    const err = await changePassword(current, next);
    setLoading(false);
    if (err) {
      setError(err);
    } else {
      toast("Your password has been updated.");
      navigate(-1);
    }
  };

  const fields = [
    { label: "Current Password", value: current, onChange: setCurrent },
    { label: "New Password", value: next, onChange: setNext },
    { label: "Confirm New Password", value: confirm, onChange: setConfirm },
  ];

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6 flex items-center gap-3">
        <button type="button" onClick={() => navigate(-1)} className="rounded-lg p-2 hover:bg-secondary">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-bold text-ink">Change Password</h1>
      </div>

      {!user?.hasPassword ? (
        <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted">
          This account uses Google, so it does not have a password on mini.wraps.
        </p>
      ) : (
        <>
          {fields.map((field) => (
            <div key={field.label} className="mb-4">
              <label className="mb-2 block text-[13px] font-medium">{field.label}</label>
              <div className="flex items-center rounded-xl border-[1.5px] border-border bg-surface px-4">
                <input
                  className="w-full py-3.5 text-[15px] outline-none"
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  placeholder="••••••••"
                  type="password"
                />
                <Lock size={16} className="text-muted" />
              </div>
            </div>
          ))}

          {error && <p className="mb-4 rounded-lg bg-danger/10 p-3 text-[13px] text-danger">{error}</p>}

          <button
            type="button"
            onClick={handleChange}
            disabled={loading}
            className="w-full rounded-xl bg-accent py-4 text-base font-bold text-white disabled:opacity-70"
          >
            {loading ? "Updating..." : "Update Password"}
          </button>
        </>
      )}
    </div>
  );
}
