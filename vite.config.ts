import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "http://localhost:3001" } },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/recharts")) return "charts";
          if (id.includes("node_modules/jspdf")) return "pdf";
          if (id.includes("node_modules/lucide-react")) return "icons";
          if (id.includes("node_modules/qrcode")) return "qr";
          if (id.includes("node_modules/react-dom") || id.includes("node_modules/react/") || id.includes("node_modules/scheduler")) return "react-vendor";
          if (id.includes("node_modules/")) {
            const packagePath = id.split("node_modules/").pop()?.split("/") ?? [];
            const packageName = packagePath[0]?.startsWith("@")
              ? `${packagePath[0]}-${packagePath[1]}`
              : packagePath[0];
            if (packageName && packageName !== "dom-helpers") return `vendor-${packageName.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
          }
        },
      },
    },
  },
});
