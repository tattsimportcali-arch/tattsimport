import type { Metadata } from "next";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { Marca } from "@/components/marca/Marca";
import { NavPanel, NavPanelBase } from "@/components/marca/NavPanel";
import { cerrarSesion } from "@/modules/auth/actions";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s | Panel Tatts" },
  robots: { index: false, follow: false },
};

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="tema-panel min-h-dvh">
      <header className="sticky top-0 z-20 bg-carbon-900 text-hueso">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
          <Marca href="/admin" subtitulo="Panel de administración" />
          <div className="order-3 w-full sm:order-none sm:w-auto">
            <Suspense fallback={<NavPanelBase />}>
              <NavPanel />
            </Suspense>
          </div>
          <form action={cerrarSesion} className="ml-auto">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-carbon-300 hover:bg-carbon-800 hover:text-hueso"
            >
              <LogOut className="size-4" aria-hidden />
              Salir
            </button>
          </form>
        </div>
      </header>
      {children}
    </div>
  );
}
