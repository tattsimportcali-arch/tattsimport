/** Arma el CSV de un reporte (puro: recibe datos, devuelve texto). */
import { ESTADO_INFO } from "@/modules/orders/estados";
import { aCSV, type Celda } from "./csv";
import { aISO, nombreDia, type Rango } from "./periodos";
import type { Reporte } from "./queries";

const horaColombia = (fecha: Date) =>
  new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(fecha);

export function csvDelReporte(rango: Rango, reporte: Reporte): { nombre: string; contenido: string } {
  const nombre = `tatts-reporte-${rango.periodo}-${aISO(rango.inicio)}.csv`;

  if (rango.periodo === "dia") {
    const filas: Celda[][] = reporte.pedidos.map((p) => [
      p.numero,
      aISO(rango.inicio),
      horaColombia(p.creadoAt),
      p.cliente,
      p.ciudad,
      ESTADO_INFO[p.estado].etiqueta,
      p.referencias,
      p.pares,
      p.total,
      p.estado === "COMPLETADO" ? (p.valorFinal ?? p.total) : null,
      p.ganancia,
    ]);
    const k = reporte.kpis;
    filas.push(["TOTAL", "", "", `${k.generados} pedidos`, "", `${k.completados} completados`, "", reporte.pedidos.reduce((a, p) => a + p.pares, 0), reporte.pedidos.reduce((a, p) => a + p.total, 0), k.vendido, k.ganancia]);
    return {
      nombre,
      contenido: aCSV(
        ["Pedido", "Fecha", "Hora", "Cliente", "Ciudad", "Estado", "Referencias", "Pares", "Total estimado", "Valor final", "Ganancia"],
        filas,
      ),
    };
  }

  const filas: Celda[][] = reporte.filas.map((f) => [
    f.iso,
    nombreDia(f.dia),
    f.generados,
    f.completados,
    f.cancelados,
    f.pendientes,
    f.vendido,
    f.estimado,
    f.paresVendidos,
  ]);
  const suma = (campo: "generados" | "completados" | "cancelados" | "pendientes" | "vendido" | "estimado" | "paresVendidos") =>
    reporte.filas.reduce((a, f) => a + f[campo], 0);
  filas.push([
    "TOTAL",
    rango.titulo,
    suma("generados"),
    suma("completados"),
    suma("cancelados"),
    suma("pendientes"),
    suma("vendido"),
    suma("estimado"),
    suma("paresVendidos"),
  ]);
  return {
    nombre,
    contenido: aCSV(
      ["Fecha", "Día", "Pedidos generados", "Completados", "Cancelados", "Pendientes", "Vendido", "Estimado pendiente", "Pares vendidos"],
      filas,
    ),
  };
}
