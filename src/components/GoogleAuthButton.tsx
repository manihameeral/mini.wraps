import { useState } from "react";
import { useAuth, type GoogleProfile } from "../context/AuthContext";

interface TokenResponse {
  access_token?: string;
}

interface TokenClient {
  requestAccessToken: (override?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: TokenResponse) => void;
            error_callback?: () => void;
          }) => TokenClient;
        };
      };
    };
  }
}

let scriptPromise: Promise<void> | null = null;

function loadGoogleScript() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error("Google failed to load"));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

export function GoogleAuthButton({
  onError,
  disabled,
}: {
  onError: (message: string) => void;
  disabled?: boolean;
}) {
  const { loginWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) {
      onError("Google sign-in is not set up on this site yet.");
      return;
    }

    setBusy(true);
    onError("");
    try {
      await loadGoogleScript();
      const google = window.google;
      if (!google) throw new Error("Google failed to load");

      const client = google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        callback: (response) => {
          void finish(response.access_token);
        },
        error_callback: () => {
          setBusy(false);
        },
      });
      client.requestAccessToken({ prompt: "select_account" });
    } catch {
      onError("Google sign-in could not start. Check your connection and try again.");
      setBusy(false);
    }
  }

  async function finish(accessToken?: string) {
    if (!accessToken) {
      onError("Google sign-in was cancelled.");
      setBusy(false);
      return;
    }
    try {
      const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) {
        onError("Could not read your Google account.");
        return;
      }
      const info = (await res.json()) as GoogleProfile;
      const err = await loginWithGoogle(info);
      if (err) onError(err);
    } catch {
      onError("Could not reach Google. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      disabled={disabled || busy}
      className="flex w-full items-center justify-center gap-3 rounded-full border border-border bg-surface py-3.5 text-sm font-semibold text-ink transition hover:border-ink disabled:opacity-70"
    >
      <GoogleMark />
      {busy ? "Connecting..." : "Continue with Google"}
    </button>
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.02-3.7H.96v2.33A9 9 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.98 10.72A5.4 5.4 0 0 1 3.7 9c0-.6.1-1.18.28-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.05l3.02-2.33z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.02 2.33C4.68 5.16 6.66 3.58 9 3.58z"
      />
    </svg>
  );
}
