// Copies browser assets that ship inside npm packages into public/.
import { copyFileSync, cpSync, mkdirSync } from "node:fs";

mkdirSync("public/dict", { recursive: true });
copyFileSync("node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "public/pdf.worker.min.mjs");
cpSync("node_modules/pdfjs-dist/standard_fonts", "public/standard_fonts", { recursive: true });
for (const [pkg, name] of [
  ["dictionary-en", "en-US"],
  ["dictionary-en-gb", "en-GB"],
]) {
  copyFileSync(`node_modules/${pkg}/index.aff`, `public/dict/${name}.aff`);
  copyFileSync(`node_modules/${pkg}/index.dic`, `public/dict/${name}.dic`);
}
