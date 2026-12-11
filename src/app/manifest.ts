import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tatts Import",
    short_name: "Tatts Import",
    description: "Calzado al por mayor y al detal en el centro de Cali.",
    start_url: "/",
    display: "standalone",
    background_color: "#333333",
    theme_color: "#2c2c2c",
    lang: "es-CO",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
