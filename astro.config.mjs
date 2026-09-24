import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://hrvs.dev",
  integrations: [sitemap()],
  markdown: {
    syntaxHighlight: false,
  },
  vite: {
    ssr: {
      external: ["@resvg/resvg-js"],
    },
  },
});
