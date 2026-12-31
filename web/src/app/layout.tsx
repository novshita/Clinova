import type { Metadata } from "next";
import { Suspense } from "react";
import { Bricolage_Grotesque, Figtree, Noto_Sans_Devanagari } from "next/font/google";
import AuthGuard from "@/components/AuthGuard";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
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
    <html lang="en" suppressHydrationWarning className={`${figtree.variable} ${bricolage.variable} ${devanagari.variable} h-full antialiased`}>
      <head>
        {/* set the theme before first paint, so there is no light flash before the settings load */}
        <script dangerouslySetInnerHTML={{ __html: `try{var s=JSON.parse(localStorage.getItem("clinova:settings")||"{}"),t=s.theme||"dark";document.documentElement.dataset.theme=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"}catch(e){document.documentElement.dataset.theme="dark"}` }} />
      </head>
      <body className="min-h-full flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-accent focus:shadow-lg">Skip to main content</a>
        <StoreInit />
        <Toaster />
        <div role="note" className="bg-amber-100 text-amber-900 text-sm font-semibold text-center py-1.5 px-4">
          Demo. Synthetic data only. Not a medical device.
        </div>
        <Suspense fallback={null}>
          <Header />
        </Suspense>
        <div className="flex flex-1">
          <Suspense fallback={null}><Sidebar /></Suspense>
          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-8 outline-none"><Suspense fallback={null}><AuthGuard>{children}</AuthGuard></Suspense></main>
        </div>
        <Suspense fallback={null}>
          <Footer />
        </Suspense>
      </body>
    </html>
  );
}
