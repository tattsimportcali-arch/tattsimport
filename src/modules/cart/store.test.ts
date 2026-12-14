import { describe, expect, it } from "vitest";
import { normalizarLineas } from "./store";

const linea = (extra: Record<string, unknown>) => ({
  clave: "vieja",
  productoId: "p1",
  slug: "retro-high",
  nombre: "Retro High",
  referencia: "TI-1001",
  imagenId: null,
  talla: 38,
  curva: null,
  cantidad: 1,
  precioUnitario: 105_000,
  paresPorPaquete: 1,
  ...extra,
});

describe("carrito guardado", () => {
  it("convierte las líneas en Unidad a Par y suma la misma talla", () => {
    const lineas = normalizarLineas([
      linea({ modalidad: "UNIDAD", cantidad: 2 }),
      linea({ modalidad: "PAR", cantidad: 1 }),
      linea({ modalidad: "UNIDAD", talla: 40 }),
    ]);
    expect(lineas).toHaveLength(2);
    expect(lineas.every((l) => l.modalidad === "PAR")).toBe(true);
    expect(lineas.find((l) => l.talla === 38)?.cantidad).toBe(3);
    expect(new Set(lineas.map((l) => l.clave)).size).toBe(2);
  });

  it("descarta lo que no es una línea válida", () => {
    expect(normalizarLineas([null, "x", linea({ modalidad: "MEDIA" }), linea({ modalidad: "PAR", talla: "38" })])).toEqual([]);
  });
});
