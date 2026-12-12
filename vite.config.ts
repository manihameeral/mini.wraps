import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { recommendPlugin } from "./server/geminiRecommend.ts";
import { offerMailPlugin } from "./server/offerMailPlugin.ts";
import { paymentProofPlugin } from "./server/paymentProofPlugin.ts";
import { shopPlugin } from "./server/shopPlugin.ts";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  if (env.RESEND_API_KEY) process.env.RESEND_API_KEY = env.RESEND_API_KEY;
  if (env.OFFERS_FROM_EMAIL) process.env.OFFERS_FROM_EMAIL = env.OFFERS_FROM_EMAIL;
  if (env.SITE_URL) process.env.SITE_URL = env.SITE_URL;
  if (env.ORDER_NOTIFY_EMAIL) process.env.ORDER_NOTIFY_EMAIL = env.ORDER_NOTIFY_EMAIL;
  if (env.ADMIN_EMAIL) process.env.ADMIN_EMAIL = env.ADMIN_EMAIL;
  if (env.GEMINI_API_KEY) process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
  return {
    plugins: [
      react(),
      tailwindcss(),
      recommendPlugin(env.GEMINI_API_KEY ?? ""),
      offerMailPlugin(),
      paymentProofPlugin(),
      shopPlugin(),
    ],
    server: {
      host: true,
      port: 5173,
      strictPort: true,
    },
  };
});
