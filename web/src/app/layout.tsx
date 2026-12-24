import type { Metadata } from "next";
import { Suspense } from "react";
import { Bricolage_Grotesque, Figtree, Noto_Sans_Devanagari } from "next/font/google";
import AuthGuard from "@/components/AuthGuard";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import StoreInit from "@/components/StoreInit";
import Toaster from "@/components/Toaster";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });
const devanagari = Noto_Sans_Devanagari({ variable: "--font-devanagari", subsets: ["devanagari"] });

export const metadata: Metadata = {
  title: { default: "Clinova", template: "%s · Clinova" },
  description: "Real-time clinic flow demo. Synthetic data only.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${figtree.variable} ${bricolage.variable} ${devanagari.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-accent focus:shadow-lg">Skip to main content</a>
        <StoreInit />
        <Toaster />
        <div role="note" className="bg-amber-100 text-amber-900 text-sm font-semibold text-center py-1.5 px-4">
          Demo. Synthetic data only. Not a medical device.
        </div>
        <Suspense fallback={null}>
          <Header />
        </Suspense>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none"><Suspense fallback={null}><AuthGuard>{children}</AuthGuard></Suspense></main>
        <Suspense fallback={null}>
          <Footer />
        </Suspense>
      </body>
    </html>
  );
}
