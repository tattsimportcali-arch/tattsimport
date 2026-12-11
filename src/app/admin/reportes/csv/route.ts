import { haySesion } from "@/modules/auth/session";
import { csvDelReporte } from "@/modules/reports/exportar";
import { desdeISO, diaEnColombia, esPeriodo, rangoDelPeriodo } from "@/modules/reports/periodos";
import { obtenerReporte } from "@/modules/reports/queries";

/** Descarga del reporte en CSV. El proxy ya exige sesión; aquí se verifica otra vez. */
export async function GET(request: Request) {
  if (!(await haySesion())) {
    return new Response("No autorizado", { status: 401 });
  }

  const url = new URL(request.url);
  const periodoParam = url.searchParams.get("periodo");
  const periodo = esPeriodo(periodoParam) ? periodoParam : "dia";
  const referencia = desdeISO(url.searchParams.get("fecha")) ?? diaEnColombia(new Date());

  const rango = rangoDelPeriodo(periodo, referencia);
  const reporte = await obtenerReporte(rango, periodo === "dia");
  const { nombre, contenido } = csvDelReporte(rango, reporte);

  return new Response(contenido, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nombre}"`,
      "Cache-Control": "no-store",
    },
  });
}
