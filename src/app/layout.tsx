import type { Metadata, Viewport } from "next";
import { Anton, Montserrat } from "next/font/google";
import { urlDelSitio } from "@/config/sitio";
import "./globals.css";

/**
 * Títulos, precios y cifras. Condensada y pesada, como la etiqueta de precio de una tienda de
 * sneakers; cabe en las tarjetas angostas del celular. Tiene un solo peso (400).
 * next/font la descarga en la build y la sirve desde el mismo dominio: cero llamadas a Google.
 */
const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-anton",
  display: "swap",
});

/** Textos e interfaz. Variable (100–900): un solo archivo cubre todos los pesos. */
const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(urlDelSitio()),
  title: {
    default: "Tatts Import: calzado al por mayor y al detal en Cali",
    template: "%s | Tatts Import",
  },
  description:
    "Bodega de calzado en el centro de Cali. Compra por unidad, par, docena o caja y recibe en cualquier ciudad de Colombia. Pedidos por WhatsApp.",
  applicationName: "Tatts Import",
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: "Tatts Import",
  },
};

export const viewport: Viewport = {
  themeColor: "#2c2c2c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CO" className={`${anton.variable} ${montserrat.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
