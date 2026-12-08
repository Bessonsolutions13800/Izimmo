import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/figtree";
import "./globals.css";

const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: { default: "IZIMMO — Vendez mieux. Achetez autrement.", template: "%s · IZIMMO" },
  description: "Valorisez votre bien, rencontrez les bons acheteurs et pilotez votre vente avec votre assistant immobilier personnel, pour 9 € TTC par mois.",
  applicationName: "IZIMMO",
  openGraph: { type: "website", locale: "fr_FR", siteName: "IZIMMO" },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { themeColor: "#1e3b2f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
