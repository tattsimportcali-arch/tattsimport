import { Suspense } from "react";
import { BarraCarrito } from "@/modules/cart/components/BarraCarrito";
import { CarritoDrawer } from "@/modules/cart/components/CarritoDrawer";
import { BarraSuperior, ContactoPie, Encabezado, PieDePagina, RedesBarra } from "@/modules/portada/marco";

export default function TiendaLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col bg-fondo text-texto">
      <BarraSuperior
        redes={
          <Suspense fallback={null}>
            <RedesBarra />
          </Suspense>
        }
      />
      <Encabezado />

      <main className="flex-1">{children}</main>

      <PieDePagina
        contacto={
          <Suspense fallback={null}>
            <ContactoPie />
          </Suspense>
        }
      />

      {/* usePathname es dato de la URL en tiempo de ejecución: va dentro de Suspense. */}
      <Suspense fallback={null}>
        <BarraCarrito />
      </Suspense>
      <CarritoDrawer />
    </div>
  );
}
