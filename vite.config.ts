import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
    prerender: {
      enabled: true,
      crawlLinks: false,
      failOnError: false,
    },
    pages: [
      { path: "/" },
      { path: "/about" },
      { path: "/contact" },
      { path: "/projects" },
      { path: "/services" },
      { path: "/sitemap" },
    ],
  },
});
