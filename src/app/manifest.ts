import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ConserjerIA",
    short_name: "ConserjerIA",
    description: "Administración inteligente de edificios.",
    lang: "es-AR",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#0F172A",
    orientation: "any",
    categories: ["business", "finance"],
    shortcuts: [
      { name: "Mis expensas", url: "/dashboard/cobranzas", icons: [{ src: "/brand/icon-192.png", sizes: "192x192" }] },
      { name: "Libro Digital", url: "/dashboard/libro", icons: [{ src: "/brand/icon-192.png", sizes: "192x192" }] },
    ],
    icons: [192, 512].flatMap((n) => [
      { src: "/brand/icon-" + n + ".png", sizes: n + "x" + n, type: "image/png", purpose: "any" as const },
      { src: "/brand/icon-" + n + ".png", sizes: n + "x" + n, type: "image/png", purpose: "maskable" as const },
    ]),
  };
}
