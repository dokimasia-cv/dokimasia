import type { PdfDoc, PdfImage, PdfItem } from "./types";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

type Matrix = [number, number, number, number, number, number];

function multiply(m: Matrix, n: Matrix): Matrix {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

const BOLD = /bold|black|heavy|semibold|demi/i;

type PdfJs = typeof import("pdfjs-dist");

// Limits for an untrusted file. Pages past MAX_PAGES are counted but not read.
export const MAX_PDF_BYTES = 20_000_000;
export const MAX_PAGES = 30;
const MAX_ITEMS = 40_000;
const MAX_STR = 2000;
const MAX_IMAGE_PIXELS = 4096 * 4096;
const TIMEOUT_MS = 30_000;

// Browser entry: pdf.js needs a worker, served from public/ on the same origin.
export async function extractPdf(data: ArrayBuffer): Promise<PdfDoc> {
  if (data.byteLength > MAX_PDF_BYTES)
    throw new Error(`PDF is over ${MAX_PDF_BYTES / 1_000_000} MB`);
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `${BASE_PATH}/pdf.worker.min.mjs`;
  return extractWith(pdfjs, data);
}

// Shared with scripts that run pdf.js outside the browser.
export async function extractWith(
  pdfjs: PdfJs,
  data: ArrayBuffer,
  standardFontDataUrl = `${BASE_PATH}/standard_fonts/`,
): Promise<PdfDoc> {
  // fontExtraProperties keeps real font names, which is how bold is detected.
  // Nothing is drawn, so fonts never reach the page; XFA forms, WebAssembly
  // decoders and oversized images are off because the file is untrusted.
  const task = pdfjs.getDocument({
    data: new Uint8Array(data),
    fontExtraProperties: true,
    standardFontDataUrl,
    useWasm: false,
    enableXfa: false,
    disableFontFace: true,
    useSystemFonts: false,
    maxImageSize: MAX_IMAGE_PIXELS,
    stopAtErrors: false,
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("PDF took too long to read")), TIMEOUT_MS);
  });
  try {
    return await Promise.race([read(pdfjs, task), timeout]);
  } finally {
    clearTimeout(timer);
    // Ends the worker's copy of the document, also when the timeout won.
    task.destroy().catch(() => {});
  }
}

async function read(pdfjs: PdfJs, task: ReturnType<PdfJs["getDocument"]>): Promise<PdfDoc> {
  const pdf = await task.promise;
  const items: PdfItem[] = [];
  const images: PdfImage[] = [];
  let pageWidth = 0;
  let pageHeight = 0;

  for (let p = 1; p <= Math.min(pdf.numPages, MAX_PAGES) && items.length < MAX_ITEMS; p++) {
    const page = await pdf.getPage(p);
    const view = page.getViewport({ scale: 1 });
    if (p === 1) {
      pageWidth = view.width;
      pageHeight = view.height;
    }

    // The operator list loads fonts into commonObjs, which gives real font names.
    const ops = await page.getOperatorList();
    const content = await page.getTextContent();

    for (const raw of content.items) {
      if (!("str" in raw) || !raw.str.trim()) continue;
      const [a, b, , , e, f] = raw.transform as Matrix;
      let fontName = content.styles[raw.fontName]?.fontFamily ?? "";
      try {
        const font = page.commonObjs.get(raw.fontName) as { name?: string } | undefined;
        if (font?.name) fontName = font.name;
      } catch {
        // Font not resolved; fall back to the family name.
      }
      items.push({
        str: raw.str.length > MAX_STR ? raw.str.slice(0, MAX_STR) : raw.str,
        x: e,
        y: view.height - f,
        w: raw.width,
        size: Math.hypot(a, b),
        bold: BOLD.test(fontName),
        font: fontName.slice(0, 80),
        page: p,
      });
    }

    // Track the transform stack to find where images are painted.
    const stack: Matrix[] = [];
    let ctm: Matrix = [1, 0, 0, 1, 0, 0];
    const { OPS } = pdfjs;
    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i];
      if (fn === OPS.save) stack.push(ctm);
      else if (fn === OPS.restore) ctm = stack.pop() ?? [1, 0, 0, 1, 0, 0];
      else if (fn === OPS.transform) ctm = multiply(ctm, ops.argsArray[i] as Matrix);
      else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) {
        const w = Math.hypot(ctm[0], ctm[1]);
        const h = Math.hypot(ctm[2], ctm[3]);
        if (w > 20 && h > 20 && images.length < 1000) {
          images.push({ x: ctm[4], y: view.height - ctm[5] - h, w, h, page: p });
        }
      }
    }
    page.cleanup();
  }

  return { items, images, pages: pdf.numPages, pageWidth, pageHeight };
}
