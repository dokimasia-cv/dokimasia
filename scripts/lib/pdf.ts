/**
 * @file Reads a PDF from disk into the parser's PdfDoc with pdf.js, the way the browser
 * does. Shared by the dump and render scripts.
 * @author David @dvhsh (https://dvh.sh)
 * @created 2026-12-06
 * @modified 2026-12-06
 */

import { readFileSync } from "node:fs";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { extractWith } from "../../src/lib/pdf/extract";
import type { PdfDoc } from "../../src/lib/pdf/types";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "../../node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs",
  import.meta.url,
).href;

/**
 * Extracts a PDF file's text items and layout.
 * @param file Path to the PDF.
 * @returns The extracted document.
 */
export const readPdf = async (file: string): Promise<PdfDoc> => {
  const buf = readFileSync(file);
  return extractWith(
    pdfjs as never,
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer,
    "node_modules/pdfjs-dist/standard_fonts/",
  );
};
