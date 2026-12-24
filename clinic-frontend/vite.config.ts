import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  server: {
    port: 3000,
    proxy: {
      "/api": "http://127.0.0.1:8080",
      "/swagger-ui.html": "http://127.0.0.1:8080",
      "/swagger-ui": "http://127.0.0.1:8080",
      "/v3/api-docs": "http://127.0.0.1:8080",
    },
  },
});
