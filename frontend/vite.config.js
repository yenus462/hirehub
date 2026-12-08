import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// strictPort: if 5173 is busy, stop instead of silently using another port,
// because the backend only allows requests from http://localhost:5173.
// host: true makes the dev server reachable from outside a container later.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true, host: true },
});