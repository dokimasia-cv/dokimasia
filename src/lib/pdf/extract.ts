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

// Browser entry: pdf.js needs a worker, served from public/.
export async function extractPdf(data: ArrayBuffer): Promise<PdfDoc> {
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
  const pdf = await pdfjs.getDocument({
    data: new Uint8Array(data),
    fontExtraProperties: true,
    standardFontDataUrl,
  }).promise;
  const items: PdfItem[] = [];
  const images: PdfImage[] = [];
  let pageWidth = 0;
  let pageHeight = 0;

  for (let p = 1; p <= pdf.numPages; p++) {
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
        str: raw.str,
        x: e,
        y: view.height - f,
        w: raw.width,
        size: Math.hypot(a, b),
        bold: BOLD.test(fontName),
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
        if (w > 20 && h > 20) {
          images.push({ x: ctm[4], y: view.height - ctm[5] - h, w, h, page: p });
        }
      }
    }
  }

  return { items, images, pages: pdf.numPages, pageWidth, pageHeight };
}
