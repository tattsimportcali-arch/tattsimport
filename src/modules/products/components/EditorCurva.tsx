"use client";

import { RotateCcw } from "lucide-react";
import { Contador } from "@/components/ui/Contador";
import { cx } from "@/components/ui/estilos";
import { curvaSugerida, totalCurva, type Curva } from "../curvas";

type Props = {
  tallas: number[];
  valor: Curva;
  onChange: (curva: Curva) => void;
  /** Pares que debe sumar la curva (12 en docena, N en caja). */
  total: number;
  /** Curva a la que vuelve "Restablecer" (por defecto, la sugerida). */
  base?: Curva;
  tema?: "tienda" | "panel";
  titulo?: string;
};

export function EditorCurva({ tallas, valor, onChange, total, base, tema = "tienda", titulo = "Curva de tallas" }: Props) {
  const suma = totalCurva(valor);
  const cuadra = suma === total;
  const referencia = base ?? curvaSugerida(tallas, total);
  const distinta = JSON.stringify(referencia) !== JSON.stringify(valor);

  function cambiar(talla: number, n: number) {
    const siguiente: Curva = { ...valor, [String(talla)]: n };
    if (n === 0) delete siguiente[String(talla)];
    onChange(siguiente);
  }

  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{titulo}</legend>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold" aria-hidden>
          {titulo}
        </span>
        <span
          className={cx(
            "text-sm font-bold tabular-nums",
            cuadra ? (tema === "tienda" ? "text-oro-texto" : "text-emerald-700") : "text-red-500",
          )}
          aria-live="polite"
        >
          {suma} de {total} pares
        </span>
      </div>

      <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {tallas.map((talla) => {
          const n = valor[String(talla)] ?? 0;
          return (
            <li
              key={talla}
              className={cx(
                "flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5",
                tema === "tienda" ? "border border-linea bg-fondo" : "border border-black/10 bg-white",
                n === 0 && "opacity-60",
              )}
            >
              <span className="text-base font-bold tabular-nums">{talla}</span>
              <Contador
                valor={n}
                onChange={(v) => cambiar(talla, v)}
                min={0}
                max={total}
                etiqueta={`pares talla ${talla}`}
                tema={tema}
                tamano="sm"
              />
            </li>
          );
        })}
      </ul>

      <div className="mt-2 flex min-h-6 items-center justify-between gap-3 text-xs">
        <span className={cx(cuadra ? "invisible" : "text-red-500")}>
          {suma < total ? `Faltan ${total - suma} pares` : `Sobran ${suma - total} pares`}
        </span>
        {distinta && (
          <button
            type="button"
            onClick={() => onChange(referencia)}
            className={cx(
              "inline-flex items-center gap-1 underline underline-offset-2",
              tema === "tienda" ? "text-suave hover:text-texto" : "text-black/60 hover:text-tinta",
            )}
          >
            <RotateCcw className="size-3.5" aria-hidden />
            Restablecer curva
          </button>
        )}
      </div>
    </fieldset>
  );
}
