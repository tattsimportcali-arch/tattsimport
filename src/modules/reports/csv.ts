/**
 * CSV pensado para Excel en español (Colombia):
 * - separador ";" (Excel en español usa la coma como separador decimal, con "," todo cae en una columna),
 * - BOM UTF-8 para que las tildes y la ñ se vean bien,
 * - números sin separador de miles para que Excel los sume.
 *
 * Seguridad: los textos que escribió el público (nombre, ciudad) se neutralizan si empiezan por
 * = + - @ (inyección de fórmulas en Excel / "CSV injection").
 */

export type Celda = string | number | null | undefined;

function celda(valor: Celda): string {
  if (valor == null) return "";
  if (typeof valor === "number") return Number.isFinite(valor) ? String(valor) : "";
  let s = valor;
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function aCSV(encabezados: string[], filas: Celda[][]): string {
  return `﻿${[encabezados, ...filas].map((fila) => fila.map(celda).join(";")).join("\r\n")}\r\n`;
}
