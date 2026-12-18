import type { Metadata, Viewport } from "next";
import { Fraunces, Outfit } from "next/font/google";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-serif",
});

const sans = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Wishlist de Navidad de Irene",
  description:
    "Elige un regalo de la wishlist de Navidad de Irene. Cada regalo lo puede elegir una sola persona.",
  applicationName: "Wishlist de Navidad de Irene",
  openGraph: {
    title: "Wishlist de Navidad de Irene",
    description:
      "Elige un regalo de la wishlist de Navidad de Irene. Cada regalo lo puede elegir una sola persona.",
    locale: "es_ES",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#1e4636",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${display.variable} ${sans.variable}`}>
      <body>
        <div className="ribbon" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
