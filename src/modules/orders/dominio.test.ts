import { describe, expect, it } from "vitest";
import { curvaSugerida, totalCurva, validarCurva } from "@/modules/products/curvas";
import { esModalidad, modalidadesDisponibles, paresPorPaquete, precioPorPar } from "@/modules/products/modalidades";
import { itemCarritoSchema } from "./schemas";
import { formatCOP, normalizarCelularCO, parsearPesos } from "@/lib/formato";
import { puedeTransicionar } from "./estados";

describe("estados del pedido", () => {
  it("un pendiente se completa o se cancela", () => {
    expect(puedeTransicionar("PENDIENTE_WPP", "COMPLETADO")).toBe(true);
    expect(puedeTransicionar("PENDIENTE_WPP", "CANCELADO")).toBe(true);
  });

  it("un completado o cancelado solo vuelve a pendiente (corregir un clic equivocado)", () => {
    expect(puedeTransicionar("COMPLETADO", "PENDIENTE_WPP")).toBe(true);
    expect(puedeTransicionar("CANCELADO", "PENDIENTE_WPP")).toBe(true);
    expect(puedeTransicionar("COMPLETADO", "CANCELADO")).toBe(false);
    expect(puedeTransicionar("CANCELADO", "COMPLETADO")).toBe(false);
  });
});

describe("curvas", () => {
  it("la curva sugerida suma exacto y carga el sobrante al centro", () => {
    const c = curvaSugerida([37, 38, 39, 40, 41], 12);
    expect(totalCurva(c)).toBe(12);
    expect(c["39"]).toBeGreaterThanOrEqual(c["37"]);
    expect(totalCurva(curvaSugerida([35, 36, 37, 38, 39, 40, 41], 24))).toBe(24);
  });

  it("valida tallas y total", () => {
    expect(validarCurva({ "38": 6, "39": 6 }, [38, 39], 12)).toBeNull();
    expect(validarCurva({ "38": 6, "39": 5 }, [38, 39], 12)).toMatch(/suma 11/);
    expect(validarCurva({ "45": 12 }, [38, 39], 12)).toMatch(/talla 45/);
  });
});

describe("modalidades y dinero", () => {
  const p = { precioPar: 120_000, precioDocena: 1_260_000, precioCaja: 2_400_000, paresPorCaja: 24 };

  it("el detal se vende por par: Unidad ya no es una modalidad", () => {
    expect(modalidadesDisponibles(p)).toEqual(["PAR", "DOCENA", "CAJA"]);
    expect(modalidadesDisponibles({ ...p, precioDocena: null, precioCaja: null })).toEqual(["PAR"]);
    expect(esModalidad("UNIDAD")).toBe(false);
    expect(esModalidad("PAR")).toBe(true);
  });

  it("un pedido que aún llega con UNIDAD se recibe como PAR", () => {
    const base = { productoId: "abc", talla: 38, curva: null, cantidad: 2 };
    expect(itemCarritoSchema.parse({ ...base, modalidad: "UNIDAD" }).modalidad).toBe("PAR");
    expect(itemCarritoSchema.parse({ ...base, modalidad: "DOCENA" }).modalidad).toBe("DOCENA");
    expect(itemCarritoSchema.safeParse({ ...base, modalidad: "MEDIA" }).success).toBe(false);
  });

  it("calcula pares por paquete y precio por par", () => {
    expect(paresPorPaquete(p, "DOCENA")).toBe(12);
    expect(paresPorPaquete(p, "CAJA")).toBe(24);
    expect(precioPorPar(p, "DOCENA")).toBe(105_000);
    expect(precioPorPar(p, "CAJA")).toBe(100_000);
  });

  it("formatea y parsea pesos colombianos", () => {
    expect(formatCOP(1_260_000)).toBe("$1.260.000");
    expect(formatCOP(-35_000)).toBe("-$35.000");
    expect(parsearPesos("$ 1.260.000")).toBe(1_260_000);
    expect(parsearPesos("")).toBeNull();
  });

  it("normaliza celulares colombianos para wa.me", () => {
    expect(normalizarCelularCO("300 123 4567")).toBe("573001234567");
    expect(normalizarCelularCO("+57 (300) 123-4567")).toBe("573001234567");
    expect(normalizarCelularCO("6023334455")).toBeNull(); // fijo de Cali: no tiene WhatsApp
  });
});
