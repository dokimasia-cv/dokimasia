// Positions are in PDF points with y measured from the top of the page.

export type PdfItem = {
  str: string;
  x: number;
  y: number;
  w: number;
  size: number;
  bold: boolean;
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
