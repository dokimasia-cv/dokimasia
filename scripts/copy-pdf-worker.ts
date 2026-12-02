// Serves pdf.js assets from public/ so the static export can load them.
import { copyFileSync, cpSync } from "node:fs";

copyFileSync(
  "node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  "public/pdf.worker.min.mjs",
);
cpSync("node_modules/pdfjs-dist/standard_fonts", "public/standard_fonts", { recursive: true });
