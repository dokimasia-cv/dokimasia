/**
 * @file src/lib/pdf/types.ts
 * @desc Shapes for text items, image boxes and documents extracted from a PDF. Positions
 *       are in PDF points with y measured from the top of the page.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

export type PdfItem = {
  str: string;
  x: number;
  y: number;
  w: number;
  size: number;
  bold: boolean;
  /** Font name as the PDF gives it, e.g. "BCDEEE+Calibri-Bold". */
  font?: string;
  page: number;
};

export type PdfImage = { x: number; y: number; w: number; h: number; page: number };

export type PdfDoc = {
  items: PdfItem[];
  images: PdfImage[];
  pages: number;
  pageWidth: number;
  pageHeight: number;
};
