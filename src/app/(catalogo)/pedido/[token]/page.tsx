import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getEnv } from "@/config/env";
import { formatCelular, formatCOP, formatFechaLarga } from "@/lib/formato";
import { AbrirWhatsApp } from "@/modules/orders/components/AbrirWhatsApp";
import { ESTADO_PUBLICO } from "@/modules/orders/estados";
import { aPedidoMensaje } from "@/modules/orders/mappers";
import { obtenerPedidoPublico } from "@/modules/orders/queries";
import { CurvaEtiqueta } from "@/modules/products/components/CurvaEtiqueta";
import { FotoProducto } from "@/modules/products/components/FotoProducto";
import { MODALIDAD_INFO } from "@/modules/products/modalidades";
import { TRANSPORTADORA_NOMBRE } from "@/modules/shared/colombia";
import { lineaModalidad, linkPedidoClienteATatts } from "@/modules/whatsapp/builders";

export const metadata: Metadata = {
  title: "Tu pedido",
  robots: { index: false, follow: false }, // contiene datos personales
};

export default function PedidoPage({ params, searchParams }: PageProps<"/pedido/[token]">) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 md:py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl border border-linea bg-superficie" aria-busy="true" />}>
        <DetallePedido params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function DetallePedido({
  params,
  searchParams,
}: {
  params: PageProps<"/pedido/[token]">["params"];
  searchParams: PageProps<"/pedido/[token]">["searchParams"];
}) {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  const pedido = await obtenerPedidoPublico(token);
  if (!pedido) notFound();

  const enlace = linkPedidoClienteATatts(aPedidoMensaje(pedido), getEnv().WHATSAPP_PEDIDOS);
  const estado = ESTADO_PUBLICO[pedido.estado];
  const recienEnviado = sp.wa === "1" && pedido.estado === "PENDIENTE_WPP";

  return (
    <div className="flex flex-col gap-6">
      <header className="text-center">
        <p className="text-sm text-suave">{formatFechaLarga(pedido.createdAt)}</p>
        <h1 className="titulo-oro mt-2 text-5xl sm:text-6xl">Pedido #{pedido.numero}</h1>
        <p className="mt-3 text-lg font-semibold">{recienEnviado ? "¡Pedido guardado!" : estado.titulo}</p>
        <p className="mx-auto mt-1 max-w-[44ch] text-suave">
          {recienEnviado
            ? "Abrimos WhatsApp con tu pedido: envía el mensaje y te confirmamos disponibilidad, pago y envío. Si no se abrió, toca el botón."
            : estado.detalle}
        </p>
      </header>

      {pedido.estado !== "CANCELADO" && <AbrirWhatsApp href={enlace} token={token} automatico={recienEnviado} />}

      <section aria-labelledby="titulo-resumen" className="rounded-3xl border border-linea bg-superficie p-4 sm:p-5">
        <h2 id="titulo-resumen" className="font-display text-2xl">
          Resumen
        </h2>
        <ul className="mt-4 flex flex-col divide-y divide-linea">
          {pedido.items.map((item) => (
            <li key={item.id} className="flex gap-3 py-3 first:pt-0">
              <FotoProducto imagenId={item.imagenId} nombre={item.nombreProducto} sizes="64px" className="size-16 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-3">
                  <p className="leading-snug font-semibold">{item.nombreProducto}</p>
                  <p className="font-bold tabular-nums">{formatCOP(item.subtotal)}</p>
                </div>
                <p className="text-xs text-suave">
                  Ref. {item.referencia}. {lineaModalidad(item)}
                  {!MODALIDAD_INFO[item.modalidad].porCurva && item.talla != null && <>, talla {item.talla}</>}
                </p>
                {item.curva && (
                  <div className="mt-2 overflow-x-auto">
                    <CurvaEtiqueta curva={item.curva} />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-baseline justify-between border-t border-linea pt-3">
          <span className="text-suave">Total estimado</span>
          <span className="cifra text-3xl">{formatCOP(pedido.total)}</span>
        </div>
        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-suave">Nombre</dt>
            <dd className="font-semibold">{pedido.clienteNombre}</dd>
          </div>
          <div>
            <dt className="text-suave">WhatsApp</dt>
            <dd className="font-semibold">{formatCelular(pedido.clienteTelefono)}</dd>
          </div>
          <div>
            <dt className="text-suave">Envío</dt>
            <dd className="font-semibold">
              {pedido.ciudad}
              {pedido.transportadora && <span className="font-normal text-suave">, por {TRANSPORTADORA_NOMBRE[pedido.transportadora]}</span>}
            </dd>
          </div>
        </dl>
      </section>

      <p className="text-center text-sm text-suave">
        Guarda este enlace para ver tu pedido.{" "}
        <Link href="/catalogo" className="font-semibold text-oro-texto underline underline-offset-2">
          Seguir viendo el catálogo
        </Link>
      </p>
    </div>
  );
}
