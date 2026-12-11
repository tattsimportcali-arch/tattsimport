"use client";

import { useState, useTransition } from "react";
import { Ban, Check, LoaderCircle, Megaphone, MessageCircle, Pencil, Undo2 } from "lucide-react";
import type { EstadoPedido, ModalidadVenta, Transportadora } from "@/generated/prisma/enums";
import { btnPanelPrimario, btnPanelSecundario, campoPanel, cx } from "@/components/ui/estilos";
import { formatCelular, formatCOP, parsearPesos } from "@/lib/formato";
import { CurvaEtiqueta } from "@/modules/products/components/CurvaEtiqueta";
import { FotoProducto } from "@/modules/products/components/FotoProducto";
import type { Curva } from "@/modules/products/curvas";
import { MODALIDAD_INFO } from "@/modules/products/modalidades";
import { TRANSPORTADORA_NOMBRE } from "@/modules/shared/colombia";
import { lineaModalidad, linkContactoCliente, linkDifusionBusquedaBodegas } from "@/modules/whatsapp/builders";
import { cancelarPedido, completarPedido, guardarCierre, reabrirPedido, type Resultado } from "../actions";
import { aItemMensaje } from "../mappers";
import { EstadoBadge } from "./EstadoBadge";

export type ItemVista = {
  id: string;
  referencia: string;
  nombreProducto: string;
  modalidad: ModalidadVenta;
  talla: number | null;
  curva: Curva | null;
  cantidad: number;
  paresTotales: number;
  subtotal: number;
  imagenId: string | null;
};

export type PedidoVista = {
  id: string;
  numero: number;
  estado: EstadoPedido;
  creado: string;
  clienteNombre: string;
  clienteTelefono: string;
  ciudad: string;
  transportadora: Transportadora | null;
  total: number;
  valorFinal: number | null;
  ganancia: number | null;
  items: ItemVista[];
};

export function PedidoCard({ pedido, siteUrl }: { pedido: PedidoVista; siteUrl: string }) {
  const [pendiente, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  /** Ejecuta la Server Action; el panel se refresca solo (revalidatePath en el servidor). */
  function correr(accion: () => Promise<Resultado>) {
    setError(null);
    startTransition(async () => {
      const r = await accion();
      if (!r.ok) setError(r.error);
    });
  }

  const pares = pedido.items.reduce((acc, i) => acc + i.paresTotales, 0);
  const linkBodegas = linkDifusionBusquedaBodegas(pedido.items.map((i) => aItemMensaje(i, siteUrl)));
  const spinner = <LoaderCircle className="size-4 animate-spin" aria-hidden />;

  return (
    <article
      className={cx(
        "flex min-w-0 flex-col rounded-2xl border bg-white",
        pedido.estado === "PENDIENTE_WPP" ? "border-black/15" : "border-black/10",
        pedido.estado === "CANCELADO" && "opacity-70",
      )}
      aria-labelledby={`pedido-${pedido.id}`}
    >
      <header className="flex items-start justify-between gap-3 p-4 pb-3">
        <div>
          <h2 id={`pedido-${pedido.id}`} className="font-display text-2xl leading-none">
            #{pedido.numero}
          </h2>
          <p className="mt-1 text-xs text-black/55">{pedido.creado}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <EstadoBadge estado={pedido.estado} />
          <p className="cifra text-xl">{formatCOP(pedido.total)}</p>
          <p className="-mt-1 text-[11px] text-black/45">total estimado, {pares} pares</p>
        </div>
      </header>

      <section className="flex items-start justify-between gap-3 border-y border-black/10 px-4 py-3 text-sm" aria-label="Cliente">
        <div className="min-w-0">
          <p className="font-semibold">{pedido.clienteNombre}</p>
          <p className="text-black/70">
            {pedido.ciudad}
            {pedido.transportadora && <>, por {TRANSPORTADORA_NOMBRE[pedido.transportadora]}</>}
          </p>
          <a href={`tel:+${pedido.clienteTelefono}`} className="text-black/60 underline-offset-2 hover:underline">
            {formatCelular(pedido.clienteTelefono)}
          </a>
        </div>
        <a
          href={linkContactoCliente(pedido)}
          target="_blank"
          rel="noopener noreferrer"
          className="grid size-10 shrink-0 place-items-center rounded-full border border-black/10 text-emerald-700 hover:border-emerald-600"
          aria-label={`Escribir a ${pedido.clienteNombre} por WhatsApp`}
        >
          <MessageCircle className="size-5" aria-hidden />
        </a>
      </section>

      <ul className="divide-y divide-black/5" aria-label="Productos">
        {pedido.items.map((item) => (
          <li key={item.id} className="flex gap-3 px-4 py-3">
            <FotoProducto imagenId={item.imagenId} nombre={item.nombreProducto} sizes="48px" className="size-12 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <div className="flex justify-between gap-2 text-sm">
                <p className="leading-snug font-semibold">{item.nombreProducto}</p>
                <p className="font-semibold tabular-nums">{formatCOP(item.subtotal)}</p>
              </div>
              <p className="text-xs text-black/60">
                Ref. {item.referencia}. {lineaModalidad(item)}
                {!MODALIDAD_INFO[item.modalidad].porCurva && item.talla != null && (
                  <>
                    , <strong className="text-tinta">talla {item.talla}</strong>
                  </>
                )}
              </p>
              {item.curva && (
                <div className="mt-1.5 overflow-x-auto">
                  <CurvaEtiqueta curva={item.curva} tema="panel" />
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>

      <section className="mt-auto flex flex-col gap-2 border-t border-black/10 p-4" aria-label="Acciones">
        {pedido.estado === "PENDIENTE_WPP" && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={btnPanelPrimario}
              disabled={pendiente}
              onClick={() => correr(() => completarPedido(pedido.id))}
            >
              {pendiente ? spinner : <Check className="size-4" strokeWidth={3} aria-hidden />}
              Completado
            </button>
            <button
              type="button"
              className={cx(btnPanelSecundario, "text-red-700")}
              disabled={pendiente}
              onClick={() => {
                if (window.confirm(`¿Cancelar el pedido #${pedido.numero}?`)) correr(() => cancelarPedido(pedido.id));
              }}
            >
              <Ban className="size-4" aria-hidden />
              Cancelar
            </button>
          </div>
        )}

        {pedido.estado === "COMPLETADO" && <Cierre pedido={pedido} pendiente={pendiente} correr={correr} />}

        {pedido.estado === "PENDIENTE_WPP" ? (
          <a href={linkBodegas} target="_blank" rel="noopener noreferrer" className={btnPanelSecundario}>
            <Megaphone className="size-4 text-emerald-700" aria-hidden />
            Buscar en grupos de difusión
          </a>
        ) : (
          <button
            type="button"
            className="inline-flex items-center gap-1.5 self-start text-sm text-black/55 underline-offset-2 hover:text-tinta hover:underline"
            disabled={pendiente}
            onClick={() => correr(() => reabrirPedido(pedido.id))}
          >
            {pendiente ? spinner : <Undo2 className="size-4" aria-hidden />}
            Volver a pendiente
          </button>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        )}
      </section>
    </article>
  );
}

/** Valor final y ganancia (opcionales) de la venta completada. */
function Cierre({
  pedido,
  pendiente,
  correr,
}: {
  pedido: PedidoVista;
  pendiente: boolean;
  correr: (a: () => Promise<Resultado>) => void;
}) {
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState(pedido.valorFinal != null ? formatCOP(pedido.valorFinal).slice(1) : "");
  const [ganancia, setGanancia] = useState(pedido.ganancia != null ? String(pedido.ganancia) : "");

  if (!editando) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-950">
        <dl className="flex gap-5">
          <div>
            <dt className="text-xs">Valor final</dt>
            <dd className="font-bold tabular-nums">{formatCOP(pedido.valorFinal ?? pedido.total)}</dd>
          </div>
          <div>
            <dt className="text-xs">Ganancia</dt>
            <dd className="font-bold tabular-nums">
              {pedido.ganancia != null ? formatCOP(pedido.ganancia) : "Sin registrar"}
            </dd>
          </div>
        </dl>
        <button
          type="button"
          onClick={() => setEditando(true)}
          className="inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-2"
        >
          <Pencil className="size-3.5" aria-hidden />
          Editar
        </button>
      </div>
    );
  }

  // La ganancia admite negativos (venta a pérdida): se conserva el signo "-".
  const textoGanancia = ganancia.replace(/[^\d-]/g, "");
  const gananciaNumero = textoGanancia === "" || textoGanancia === "-" ? null : Number.parseInt(textoGanancia, 10);

  return (
    <form
      className="flex flex-col gap-2 rounded-xl border border-black/10 bg-papel/60 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        correr(async () => {
          const r = await guardarCierre(pedido.id, {
            valorFinal: parsearPesos(valor),
            ganancia: gananciaNumero != null && Number.isFinite(gananciaNumero) ? gananciaNumero : null,
          });
          if (r.ok) setEditando(false);
          return r;
        });
      }}
    >
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-xs font-semibold text-black/60">
          Valor final de la venta
          <input
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            inputMode="numeric"
            className={cx(campoPanel, "py-2 tabular-nums")}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-black/60">
          Ganancia (opcional)
          <input
            value={ganancia}
            onChange={(e) => setGanancia(e.target.value)}
            inputMode="numeric"
            placeholder="Ej: 250000"
            className={cx(campoPanel, "py-2 tabular-nums")}
          />
        </label>
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" className={btnPanelSecundario} onClick={() => setEditando(false)}>
          Cerrar
        </button>
        <button type="submit" className={btnPanelPrimario} disabled={pendiente}>
          Guardar
        </button>
      </div>
    </form>
  );
}
