"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui/estilos";

const ENLACES = [
  { href: "/admin", etiqueta: "Pedidos" },
  { href: "/admin/productos", etiqueta: "Catálogo" },
  { href: "/admin/reportes", etiqueta: "Reportes" },
] as const;

export function NavPanel() {
  const ruta = usePathname();
  const activo = ENLACES.slice(1).find((e) => ruta.startsWith(e.href))?.href ?? "/admin";
  return <NavPanelBase activo={activo} />;
}

export function NavPanelBase({ activo }: { activo?: string }) {
  return (
    <nav aria-label="Secciones del panel" className="flex gap-1">
      {ENLACES.map((e) => (
        <Link
          key={e.href}
          href={e.href}
          aria-current={activo === e.href ? "page" : undefined}
          className={cx(
            "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
            activo === e.href ? "bg-oro text-black" : "text-carbon-300 hover:bg-carbon-800 hover:text-hueso",
          )}
        >
          {e.etiqueta}
        </Link>
      ))}
    </nav>
  );
}
