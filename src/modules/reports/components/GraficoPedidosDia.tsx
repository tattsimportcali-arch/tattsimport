"use client";

import { useState } from "react";
import { cx } from "@/components/ui/estilos";
import { formatCOP } from "@/lib/formato";

export type BarraDia = {
  etiqueta: string;
  corta: string;
  completados: number;
  otros: number;
  vendido: number;
  esHoy: boolean;
};

/** Tope "redondo" del eje: 1, 2, 5 × 10^n. */
function topeEje(max: number): number {
  if (max <= 4) return Math.max(1, max);
  const base = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 5, 10].map((m) => m * base).find((v) => v >= max) ?? max;
}

/**
 * Pedidos por día: columnas apiladas. Los completados (énfasis, color oro oscuro) anclados
 * a la base y el resto (pendientes o cancelados) en gris encima: la altura total es lo que
 * entró ese día. La tabla resumen de abajo tiene todos los valores (el gráfico no los esconde).
 */
export function GraficoPedidosDia({ dias }: { dias: BarraDia[] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const max = topeEje(Math.max(0, ...dias.map((d) => d.completados + d.otros)));
  const marcas = [max, max / 2, 0].filter((v, i, a) => a.indexOf(v) === i && Number.isInteger(v));
  const etiquetaCada = dias.length > 16 ? 5 : 1; // en el mes, una de cada 5 en el eje
  const d = activo != null ? dias[activo] : null;
  const iHoy = dias.findIndex((x) => x.esHoy);
  // Hoy siempre se etiqueta; las marcas regulares cercanas se omiten para que no se encimen.
  const mostrarEtiqueta = (i: number) =>
    i === iHoy || (i % etiquetaCada === 0 && (iHoy < 0 || Math.abs(i - iHoy) > 2 || etiquetaCada === 1));

  return (
    <figure className="rounded-2xl border border-black/10 bg-white p-4" aria-labelledby="titulo-grafico">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <figcaption id="titulo-grafico" className="font-bold">
          Pedidos por día
        </figcaption>
        <ul className="flex gap-4 text-xs text-black/60" aria-label="Leyenda">
          <li className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-[#8f6a07]" aria-hidden />
            Completados
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-[#d4d1ca]" aria-hidden />
            Pendientes o cancelados
          </li>
        </ul>
      </div>

      <div className="relative h-52 pl-7" onPointerLeave={() => setActivo(null)}>
        {/* Rejilla y eje Y (recesivos) */}
        {marcas.map((v) => (
          <div
            key={v}
            className="pointer-events-none absolute right-0 left-7 border-t border-black/[0.07]"
            style={{ bottom: `${(v / max) * 100}%` }}
            aria-hidden
          >
            <span className="absolute -top-2 -left-7 w-6 text-right text-[10px] text-black/45 tabular-nums">{v}</span>
          </div>
        ))}

        <div className="absolute inset-y-0 right-0 left-7 flex items-end gap-0.5">
          {dias.map((dia, i) => {
            const total = dia.completados + dia.otros;
            return (
              <button
                key={dia.etiqueta}
                type="button"
                className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end outline-none"
                onPointerEnter={() => setActivo(i)}
                onFocus={() => setActivo(i)}
                onBlur={() => setActivo(null)}
                onClick={() => setActivo(i)}
                aria-label={`${dia.etiqueta}: ${total} pedidos, ${dia.completados} completados, vendido ${formatCOP(dia.vendido)}`}
              >
                {dia.otros > 0 && (
                  <span
                    className={cx(
                      "w-full max-w-6 rounded-t-[4px] bg-[#d4d1ca] transition-opacity",
                      activo != null && activo !== i && "opacity-50",
                    )}
                    style={{ height: `${(dia.otros / max) * 100}%` }}
                  />
                )}
                {dia.completados > 0 && (
                  <span
                    className={cx(
                      "w-full max-w-6 bg-[#8f6a07] transition-opacity",
                      dia.otros > 0 ? "mt-0.5" : "rounded-t-[4px]",
                      activo != null && activo !== i && "opacity-50",
                    )}
                    style={{ height: `${(dia.completados / max) * 100}%` }}
                  />
                )}
                {total === 0 && <span className="h-px w-full max-w-6 bg-black/15" />}
              </button>
            );
          })}
        </div>

        {/* Tooltip: el valor primero, la etiqueta después */}
        {d && activo != null && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 w-48 -translate-x-1/2 rounded-xl bg-tinta px-3 py-2 text-xs text-white shadow-lg"
            style={{
              left: `clamp(6rem, calc(1.75rem + (100% - 1.75rem) * ${(activo + 0.5) / dias.length}), calc(100% - 6rem))`,
            }}
          >
            <p className="text-sm font-bold tabular-nums">
              {d.completados + d.otros} {d.completados + d.otros === 1 ? "pedido" : "pedidos"}
            </p>
            <p className="text-white/70">{d.etiqueta}</p>
            <p className="mt-1.5 flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-[#e0b23a]" aria-hidden />
              <strong className="tabular-nums">{d.completados}</strong> {d.completados === 1 ? "completado" : "completados"}
            </p>
            <p className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-[#d4d1ca]" aria-hidden />
              <strong className="tabular-nums">{d.otros}</strong> {d.otros === 1 ? "pendiente o cancelado" : "pendientes o cancelados"}
            </p>
            <p className="mt-1 text-white/80">
              Vendido <strong className="text-white tabular-nums">{formatCOP(d.vendido)}</strong>
            </p>
          </div>
        )}
      </div>

      {/* Eje X: la etiqueta se centra en su columna y puede desbordarla (no se recorta) */}
      <div className="relative mt-1.5 flex h-4 gap-0.5 pl-7" aria-hidden>
        {dias.map((dia, i) => (
          <span key={dia.etiqueta} className="relative min-w-0 flex-1">
            {mostrarEtiqueta(i) && (
              <span
                className={cx(
                  "absolute top-0 left-1/2 -translate-x-1/2 text-[10px] whitespace-nowrap tabular-nums",
                  dia.esHoy ? "font-bold text-tinta" : "text-black/45",
                )}
              >
                {dia.corta}
              </span>
            )}
          </span>
        ))}
      </div>
    </figure>
  );
}
