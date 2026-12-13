import type { Metadata, Viewport } from "next";
import { Anton, Montserrat, Permanent_Marker } from "next/font/google";
import { urlDelSitio } from "@/config/sitio";
import { CLAVE_TEMA } from "@/modules/tema/tema";
import "./globals.css";

/**
 * Títulos, precios y cifras. Condensada y pesada, como la etiqueta de precio de una tienda de
 * sneakers; cabe en las tarjetas angostas del celular. Tiene un solo peso (400).
 * next/font descarga las fuentes en la build y las sirve desde el mismo dominio: cero llamadas a Google.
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

/** Titulares de brocha del diseño (Nuevos lanzamientos, Categorías…). */
const marker = Permanent_Marker({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-marker",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(urlDelSitio()),
  title: {
    default: "Tatts Import: sneakers y calzado al por mayor y al detal en Cali",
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
  themeColor: "#0b0b0b", // la barra superior es negra en los dos modos
  width: "device-width",
  initialScale: 1,
};

/**
 * Aplica el modo guardado ANTES de pintar, para que no se vea un destello claro al
 * recargar en modo oscuro. Claro es el modo por defecto.
 */
const scriptTema = `(function(){try{document.documentElement.dataset.tema=localStorage.getItem("${CLAVE_TEMA}")==="oscuro"?"oscuro":"claro"}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: el script de arriba puede cambiar data-tema antes de hidratar.
    <html
      lang="es-CO"
      data-tema="claro"
      suppressHydrationWarning
      className={`${anton.variable} ${montserrat.variable} ${marker.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
