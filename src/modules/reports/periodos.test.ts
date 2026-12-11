import { describe, expect, it } from "vitest";
import { aCSV } from "./csv";
import { aISO, desdeISO, diaEnColombia, rangoDelPeriodo, rangoHoy } from "./periodos";

describe("día en Colombia", () => {
  it("a las 8 p. m. de Cali ya es 'mañana' en UTC, pero el reporte sigue siendo de hoy", () => {
    // 11 dic 2026, 20:00 en Bogotá = 12 dic 2026, 01:00 UTC
    const instante = new Date("2026-12-12T01:00:00Z");
    expect(aISO(diaEnColombia(instante))).toBe("2026-12-11");
  });

  it("el rango de hoy va de medianoche a medianoche de Colombia (05:00 UTC)", () => {
    const r = rangoHoy(new Date("2026-12-12T01:00:00Z"));
    expect(r.desde.toISOString()).toBe("2026-12-11T05:00:00.000Z");
    expect(r.hasta.toISOString()).toBe("2026-12-12T05:00:00.000Z");
    expect(r.esActual).toBe(true);
    expect(r.siguiente).toBeNull(); // no se puede navegar al futuro
  });
});

describe("rangos de reportes", () => {
  const ahora = new Date("2026-12-11T15:00:00Z"); // viernes 11 de diciembre de 2026, 10 a. m. en Cali

  it("semanal: de lunes a domingo", () => {
    const r = rangoDelPeriodo("semana", desdeISO("2026-12-11")!, ahora);
    expect(aISO(r.inicio)).toBe("2026-12-07"); // lunes
    expect(r.dias).toHaveLength(7);
    expect(aISO(r.dias[6])).toBe("2026-12-13"); // domingo
    expect(r.hasta.toISOString()).toBe("2026-12-14T05:00:00.000Z");
    expect(r.anterior).toBe("2026-11-30");
    expect(r.titulo).toBe("Semana del 7 al 13 de diciembre");
  });

  it("semanal que cruza de mes y de año", () => {
    const r = rangoDelPeriodo("semana", desdeISO("2027-01-01")!, new Date("2027-01-05T15:00:00Z"));
    expect(aISO(r.inicio)).toBe("2026-12-28");
    expect(r.titulo).toBe("Semana del 28 de diciembre al 3 de enero");
  });

  it("mensual: del 1 al último día, incluso en febrero bisiesto", () => {
    const r = rangoDelPeriodo("mes", desdeISO("2028-02-15")!, new Date("2028-03-10T15:00:00Z"));
    expect(r.dias).toHaveLength(29);
    expect(r.desde.toISOString()).toBe("2028-02-01T05:00:00.000Z");
    expect(r.hasta.toISOString()).toBe("2028-03-01T05:00:00.000Z");
    expect(r.titulo).toBe("Febrero de 2028");
    expect(r.siguiente).toBe("2028-03-01");
  });

  it("rechaza fechas que no existen", () => {
    expect(desdeISO("2026-02-30")).toBeNull();
    expect(desdeISO("11/12/2026")).toBeNull();
  });
});

describe("CSV para Excel en español", () => {
  it("usa ';', BOM UTF-8 y comillas cuando hace falta", () => {
    const csv = aCSV(["Cliente", "Total"], [["Pérez; Ana", 150000]]);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain('"Pérez; Ana";150000');
  });

  it("neutraliza fórmulas escritas por el público (inyección CSV)", () => {
    const csv = aCSV(["Cliente"], [["=HYPERLINK(\"http://malo\")"], ["-2+3"]]);
    expect(csv).toContain(`"'=HYPERLINK(""http://malo"")"`);
    expect(csv).toContain("'-2+3");
  });

  it("los números negativos siguen siendo números", () => {
    expect(aCSV(["Ganancia"], [[-35000]])).toContain("\r\n-35000\r\n");
  });
});
