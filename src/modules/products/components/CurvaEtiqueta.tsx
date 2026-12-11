import { cx } from "@/components/ui/estilos";
import { limpiarCurva, type Curva } from "../curvas";

/**
 * Curva de solo lectura con la forma de la etiqueta de una caja de zapatos:
 * fila de tallas arriba, pares por talla abajo.
 */
export function CurvaEtiqueta({
  curva,
  tema = "tienda",
  className,
}: {
  curva: Curva;
  tema?: "tienda" | "panel";
  className?: string;
}) {
  const entradas = Object.entries(limpiarCurva(curva));
  if (entradas.length === 0) return null;
  const borde = tema === "tienda" ? "border-carbon-600" : "border-black/15";
  return (
    <table
      className={cx("border-collapse text-center text-xs tabular-nums", className)}
      aria-label="Curva de tallas"
    >
      <tbody>
        <tr>
          <th scope="row" className={cx("border px-1.5 py-1 text-left font-medium", borde, tema === "tienda" ? "text-carbon-300" : "text-black/55")}>
            Talla
          </th>
          {entradas.map(([talla]) => (
            <td key={talla} className={cx("w-6 border px-1 py-1 font-bold", borde)}>
              {talla}
            </td>
          ))}
        </tr>
        <tr>
          <th scope="row" className={cx("border px-1.5 py-1 text-left font-medium", borde, tema === "tienda" ? "text-carbon-300" : "text-black/55")}>
            Pares
          </th>
          {entradas.map(([talla, n]) => (
            <td key={talla} className={cx("w-6 border px-1 py-1", borde)}>
              {n}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}
