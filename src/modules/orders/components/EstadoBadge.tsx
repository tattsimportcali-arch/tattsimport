import type { EstadoPedido } from "@/generated/prisma/enums";
import { cx } from "@/components/ui/estilos";
import { ESTADO_INFO, type Tono } from "../estados";

const TONOS: Record<Tono, string> = {
  alerta: "bg-amber-100 text-amber-900",
  exito: "bg-emerald-100 text-emerald-900",
  peligro: "bg-red-100 text-red-800",
};

export function EstadoBadge({ estado, className }: { estado: EstadoPedido; className?: string }) {
  const info = ESTADO_INFO[estado];
  return (
    <span className={cx("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold", TONOS[info.tono], className)}>
      {info.etiqueta}
    </span>
  );
}
