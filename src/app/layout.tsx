import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { PwaRuntime } from "@/components/pwa-runtime";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "https://conserjer-ia.vercel.app"),
  title: "ConserjerIA · Administración inteligente de edificios",
  description:
    "Plataforma de administración de consorcios en Mendoza, Argentina.",
  icons: { icon: "/brand/favicon.svg" },
  applicationName: "ConserjerIA",
  appleWebApp: { capable: true, title: "ConserjerIA", statusBarStyle: "default" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" data-scroll-behavior="smooth">
      <body><PwaRuntime />{children}</body>
    </html>
  );
}
