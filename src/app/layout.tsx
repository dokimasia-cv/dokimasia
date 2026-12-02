import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import { Footer } from "@/components/footer";
import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OfferReady",
  description: "Grade your resume in the browser. Nothing leaves your machine.",
  // Security: links and requests that leave the site carry no referrer. The CSP meta is added by scripts/postbuild.ts.
  referrer: "no-referrer",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-mono text-sm">
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
