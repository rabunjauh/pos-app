import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { ScrollToTop } from "@/components/ScrollToTop";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "KasirPro - POS & Cashflow Management",
  description: "Sistem POS dan Manajemen Keuangan Terintegrasi",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="scroll-smooth">
      <body
        className={`${inter.className} min-h-screen bg-slate-50 text-slate-800 antialiased overflow-x-hidden`}
      >
        <AppProvider>
          {children}
          <ScrollToTop />
        </AppProvider>
      </body>
    </html>
  );
}
