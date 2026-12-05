import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { LocationProvider } from "../context/LocationContext";
import { CartProvider } from "../context/CartContext";
import { LocationModal } from "../components/LocationModal";
import { CartDrawer } from "../components/CartDrawer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BlinkMe — 10-Minute Pan-Indic Grocery Quick Commerce",
  description: "India's fastest grocery search across 12 Indian languages, Hinglish and conversational intents. Delivered in 10 minutes from your local dark store.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50/50 text-slate-900 font-sans">
        <LocationProvider>
          <CartProvider>
            {children}
            <LocationModal />
            <CartDrawer />
          </CartProvider>
        </LocationProvider>
      </body>
    </html>
  );
}
