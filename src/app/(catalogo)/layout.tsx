import { Suspense } from "react";
import { connection } from "next/server";
import { MessageCircle } from "lucide-react";
import { Marca } from "@/components/marca/Marca";
import { getEnv } from "@/config/env";
import { BarraCarrito } from "@/modules/cart/components/BarraCarrito";
import { BotonCarrito } from "@/modules/cart/components/BotonCarrito";
import { CarritoDrawer } from "@/modules/cart/components/CarritoDrawer";
import { waMe } from "@/modules/whatsapp/builders";

export default function CatalogoLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-black/40 bg-carbon-900/95 backdrop-blur supports-[backdrop-filter]:bg-carbon-900/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Marca subtitulo="Bodega de calzado en Cali" />
          <BotonCarrito />
        </div>
      </header>

      <main className="flex-1 pb-28">{children}</main>

      <footer className="border-t border-black/40 bg-carbon-900">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 pb-32 text-sm text-carbon-300 sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="font-display text-base text-oro">Tatts Import</span>
            <br />
            Bodega mayorista y minorista en el centro de Cali. Despachos a toda Colombia.
          </p>
          <Suspense fallback={null}>
            <ContactoWhatsApp />
          </Suspense>
        </div>
      </footer>

      {/* usePathname es dato de la URL en tiempo de ejecución: va dentro de Suspense. */}
      <Suspense fallback={null}>
        <BarraCarrito />
      </Suspense>
      <CarritoDrawer />
    </div>
  );
}

/** Se resuelve en cada solicitud: el número viene de variables de entorno, no de la build. */
async function ContactoWhatsApp() {
  await connection();
  const { WHATSAPP_PEDIDOS } = getEnv();
  return (
    <a
      href={waMe(WHATSAPP_PEDIDOS, "¡Hola Tatts Import! Tengo una pregunta sobre el catálogo.")}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 self-start rounded-xl border border-carbon-600 px-4 py-2.5 font-semibold text-hueso hover:border-whatsapp"
    >
      <MessageCircle className="size-4 text-whatsapp" aria-hidden />
      Escríbenos por WhatsApp
    </a>
  );
}
