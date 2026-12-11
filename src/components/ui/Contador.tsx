"use client";

import { Minus, Plus } from "lucide-react";
import { cx } from "./estilos";

type Props = {
  valor: number;
  onChange: (valor: number) => void;
  min?: number;
  max?: number;
  etiqueta: string;
  tema?: "tienda" | "panel";
  tamano?: "md" | "sm";
};

/** Selector numérico táctil (+ / −). La etiqueta solo la leen los lectores de pantalla. */
export function Contador({ valor, onChange, min = 0, max = 500, etiqueta, tema = "tienda", tamano = "md" }: Props) {
  const boton = cx(
    "grid place-items-center rounded-lg transition-colors disabled:opacity-30",
    tamano === "md" ? "size-10" : "size-8",
    tema === "tienda"
      ? "bg-carbon-700 text-hueso hover:bg-carbon-600"
      : "border border-black/15 bg-white text-tinta hover:border-black/30",
  );
  return (
    <div className="inline-flex items-center gap-1.5" role="group" aria-label={etiqueta}>
      <button
        type="button"
        className={boton}
        onClick={() => onChange(Math.max(min, valor - 1))}
        disabled={valor <= min}
        aria-label={`Restar uno: ${etiqueta}`}
      >
        <Minus className={tamano === "md" ? "size-4" : "size-3.5"} strokeWidth={2.5} />
      </button>
      <output
        className={cx(
          "min-w-8 text-center font-bold tabular-nums",
          tamano === "md" ? "text-lg" : "text-base",
        )}
        aria-live="polite"
      >
        {valor}
      </output>
      <button
        type="button"
        className={boton}
        onClick={() => onChange(Math.min(max, valor + 1))}
        disabled={valor >= max}
        aria-label={`Sumar uno: ${etiqueta}`}
      >
        <Plus className={tamano === "md" ? "size-4" : "size-3.5"} strokeWidth={2.5} />
      </button>
    </div>
  );
}
