import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import { siteUrl } from "./scripts/site-url.mjs";
import { supabasePublicEnv } from "./scripts/supabase-env.mjs";

// mode "artifact": один самодостаточный HTML для превью в Claude
export default defineConfig(({ mode }) => {
  const { url, anonKey } = supabasePublicEnv({ ...loadEnv(mode, process.cwd(), ""), ...process.env });
  return {
    plugins: [react(), ...(mode === "artifact" ? [viteSingleFile()] : [])],
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(url),
      "import.meta.env.VITE_SUPABASE_ANON_KEY": JSON.stringify(anonKey),
      __SITE_URL__: JSON.stringify(siteUrl()),
      // Оптимизатор картинок работает только на Vercel (src/lib/image.js)
      __VERCEL_IMAGES__: JSON.stringify(Boolean(process.env.VERCEL) && mode !== "artifact")
    },
    build: {
      target: "es2019",
      outDir: mode === "artifact" ? "dist-artifact" : "dist",
      // Библиотеки — отдельными чанками: они меняются редко и остаются в кэше браузера
      // между деплоями, а главный файл сайта становится в разы легче.
      // В превью-артефакте всё и так склеивается в один HTML.
      rollupOptions: mode === "artifact" ? {} : {
        output: {
          manualChunks(id) {
            if (!id.includes("node_modules")) return undefined;
            if (/[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@remix-run)[\\/]/.test(id)) return "react";
            if (id.includes("@supabase")) return "supabase";
            if (/[\\/]node_modules[\\/](gsap|lenis)[\\/]/.test(id)) return "motion";
            return undefined;
          }
        }
      }
    }
  };
});
