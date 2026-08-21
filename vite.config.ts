import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { recommendPlugin } from "./server/geminiRecommend.ts";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), tailwindcss(), recommendPlugin(env.GEMINI_API_KEY ?? "")],
    server: {
      host: true,
      port: 5173,
      strictPort: true,
    },
  };
});
