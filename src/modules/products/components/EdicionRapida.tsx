"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Copy, Eye, EyeOff, LoaderCircle, Megaphone, MoreHorizontal, Pencil, Search, Send, Trash2 } from "lucide-react";
import type { CategoriaCalzado } from "@/generated/prisma/enums";
import { btnPanelPrimario, btnPanelSecundario, campoPanel, cx } from "@/components/ui/estilos";
import { formatCOP, parsearPesos } from "@/lib/formato";
import { aReferenciaMensaje } from "@/modules/orders/mappers";
import { linkBuscarReferencia, linkOfrecerReferencia } from "@/modules/whatsapp/builders";
import { actualizacionRapida, eliminarProducto } from "../actions";
import { CATEGORIA_INFO, CATEGORIAS } from "../categorias";
import { MODALIDAD_INFO, MODALIDADES } from "../modalidades";
import { FotoProducto } from "./FotoProducto";

export type FilaRapida = {
  id: string;
  slug: string;
  nombre: string;
  referencia: string;
  categoria: CategoriaCalzado;
  imagenId: string | null;
  activo: boolean;
  tallas: number[];
  paresPorCaja: number;
  precioUnidad: number | null;
  precioPar: number | null;
  precioDocena: number | null;
  precioCaja: number | null;
  creadaHoy: boolean;
  lineasPedido: number;
};

type CampoPrecio = "precioUnidad" | "precioPar" | "precioDocena" | "precioCaja";
const CAMPO: Record<(typeof MODALIDADES)[number], CampoPrecio> = {
  UNIDAD: "precioUnidad",
  PAR: "precioPar",
  DOCENA: "precioDocena",
  CAJA: "precioCaja",
};

type Borrador = Partial<Record<CampoPrecio, string>> & { activo?: boolean };

const pesos = (n: number | null) => (n != null ? formatCOP(n).slice(1) : "");
const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Pantalla de actualización diaria: precios por modalidad y visibilidad de todas las
 * referencias, editables en el sitio y guardadas de una sola vez.
 */
export function EdicionRapida({ productos, siteUrl }: { productos: FilaRapida[]; siteUrl: string }) {
  const [borradores, setBorradores] = useState<Record<string, Borrador>>({});
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState<CategoriaCalzado | "">("");
  const [visibilidad, setVisibilidad] = useState<"todas" | "visibles" | "ocultas">("todas");
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [pendiente, startTransition] = useTransition();

  const valor = (p: FilaRapida, campo: CampoPrecio) => borradores[p.id]?.[campo] ?? pesos(p[campo]);
  const activo = (p: FilaRapida) => borradores[p.id]?.activo ?? p.activo;

  /** Referencias con algún cambio real respecto a lo guardado. */
  const cambiadas = useMemo(
    () =>
      productos.filter((p) => {
        const b = borradores[p.id];
        if (!b) return false;
        if (b.activo !== undefined && b.activo !== p.activo) return true;
        return (Object.keys(CAMPO) as (keyof typeof CAMPO)[]).some((m) => {
          const campo = CAMPO[m];
          return b[campo] !== undefined && parsearPesos(b[campo]) !== p[campo];
        });
      }),
    [productos, borradores],
  );

  const visibles = productos.filter(
    (p) =>
      (!categoria || p.categoria === categoria) &&
      (visibilidad === "todas" || (visibilidad === "visibles" ? activo(p) : !activo(p))) &&
      (!busqueda || normalizar(`${p.nombre} ${p.referencia}`).includes(normalizar(busqueda))),
  );

  function editar(id: string, cambio: Borrador) {
    setAviso(null);
    setBorradores((b) => ({ ...b, [id]: { ...b[id], ...cambio } }));
  }

  function mostrarTodas(mostrar: boolean) {
    setAviso(null);
    setBorradores((b) => {
      const siguiente = { ...b };
      for (const p of visibles) siguiente[p.id] = { ...siguiente[p.id], activo: mostrar };
      return siguiente;
    });
  }

  function guardar() {
    const cambios = cambiadas.map((p) => ({
      id: p.id,
      activo: activo(p),
      precioUnidad: parsearPesos(valor(p, "precioUnidad")),
      precioPar: parsearPesos(valor(p, "precioPar")),
      precioDocena: parsearPesos(valor(p, "precioDocena")),
      precioCaja: parsearPesos(valor(p, "precioCaja")),
    }));
    startTransition(async () => {
      const r = await actualizacionRapida(cambios);
      if (r.ok) {
        setBorradores({});
        setAviso({ tipo: "ok", texto: r.mensaje ?? "Cambios guardados" });
      } else {
        setAviso({ tipo: "error", texto: r.error });
      }
    });
  }

  return (
    <div className="flex flex-col gap-3 pb-28">
      {/* Filtros y acciones en bloque */}
      <div className="flex flex-col gap-2 rounded-2xl border border-black/10 bg-white p-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-black/40" aria-hidden />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar nombre o referencia"
            aria-label="Buscar referencias"
            className={cx(campoPanel, "py-2 pl-9")}
          />
        </div>
        <div className="grid gap-2 sm:flex">
          <select
            value={categoria}
            onChange={(e) => setCategoria(e.target.value as CategoriaCalzado | "")}
            aria-label="Categoría"
            className={cx(campoPanel, "py-2 sm:w-56")}
          >
            <option value="">Todas las categorías</option>
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>
                {CATEGORIA_INFO[c].etiqueta}
              </option>
            ))}
          </select>
          <select
            value={visibilidad}
            onChange={(e) => setVisibilidad(e.target.value as typeof visibilidad)}
            aria-label="Visibilidad"
            className={cx(campoPanel, "py-2 sm:w-52")}
          >
            <option value="todas">Visibles y ocultas</option>
            <option value="visibles">En la tienda</option>
            <option value="ocultas">Ocultas</option>
          </select>
        </div>
        <div className="flex gap-2 sm:ml-auto">
          <button type="button" className={cx(btnPanelSecundario, "flex-1 py-2 whitespace-nowrap")} onClick={() => mostrarTodas(true)}>
            <Eye className="size-4" aria-hidden />
            Mostrar todas
          </button>
          <button type="button" className={cx(btnPanelSecundario, "flex-1 py-2 whitespace-nowrap")} onClick={() => mostrarTodas(false)}>
            <EyeOff className="size-4" aria-hidden />
            Ocultar todas
          </button>
        </div>
      </div>
      <p className="px-1 text-xs text-black/55">
        {visibles.length} de {productos.length} referencias. “Mostrar u ocultar todas” aplica a las que estás viendo.
      </p>

      {aviso && (
        <p
          role={aviso.tipo === "error" ? "alert" : "status"}
          className={cx(
            "rounded-xl px-4 py-2.5 text-sm",
            aviso.tipo === "ok" ? "border border-emerald-600/30 bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800",
          )}
        >
          {aviso.texto}
        </p>
      )}

      {/* Encabezado de columnas (escritorio) */}
      <div className="hidden grid-cols-[minmax(0,2.2fr)_6.5rem_repeat(4,minmax(0,1fr))_2.75rem] gap-3 px-3 text-xs font-semibold text-black/55 lg:grid">
        <span>Referencia</span>
        <span>En la tienda</span>
        {MODALIDADES.map((m) => (
          <span key={m}>{m === "CAJA" ? "Caja" : MODALIDAD_INFO[m].etiqueta}</span>
        ))}
        <span className="sr-only">Acciones</span>
      </div>

      <ul className="flex flex-col gap-2">
        {visibles.map((p) => {
          const enTienda = activo(p);
          const modificada = cambiadas.some((c) => c.id === p.id);
          return (
            <li
              key={p.id}
              className={cx(
                "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-white p-3 lg:grid-cols-[minmax(0,2.2fr)_6.5rem_repeat(4,minmax(0,1fr))_2.75rem]",
                modificada ? "border-oro-hondo ring-2 ring-oro/50" : "border-black/10",
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <FotoProducto
                  imagenId={p.imagenId}
                  nombre={p.nombre}
                  sizes="56px"
                  className={cx("size-14 shrink-0 rounded-lg", !enTienda && "opacity-50 grayscale")}
                />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{p.nombre}</p>
                  <p className="text-xs text-black/55">
                    {p.referencia}. {CATEGORIA_INFO[p.categoria].etiqueta}
                    {p.creadaHoy && <span className="ml-1.5 rounded bg-oro/40 px-1 font-semibold text-black">Nueva hoy</span>}
                  </p>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 justify-self-end text-xs font-semibold lg:justify-self-start">
                <input
                  type="checkbox"
                  role="switch"
                  checked={enTienda}
                  onChange={(e) => editar(p.id, { activo: e.target.checked })}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className="relative h-6 w-11 rounded-full bg-black/20 transition-colors peer-checked:bg-emerald-600 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tinta after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5"
                />
                <span className="w-12">{enTienda ? "Visible" : "Oculta"}</span>
              </label>

              <div className="col-span-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:contents">
                {MODALIDADES.map((m) => {
                  const campo = CAMPO[m];
                  const etiqueta = m === "CAJA" ? `Caja de ${p.paresPorCaja}` : MODALIDAD_INFO[m].etiqueta;
                  return (
                    <label key={m} className="flex flex-col gap-1 text-[11px] font-semibold text-black/50">
                      <span className="lg:sr-only">{etiqueta}</span>
                      <span className="relative">
                        <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-black/40">$</span>
                        <input
                          value={valor(p, campo)}
                          onChange={(e) => editar(p.id, { [campo]: e.target.value })}
                          onBlur={(e) => editar(p.id, { [campo]: pesos(parsearPesos(e.target.value)) })}
                          inputMode="numeric"
                          placeholder="No"
                          aria-label={`${etiqueta} de ${p.nombre}`}
                          className={cx(campoPanel, "py-2 pl-6 text-sm font-semibold text-tinta tabular-nums")}
                        />
                      </span>
                    </label>
                  );
                })}
              </div>

              <MenuReferencia producto={p} siteUrl={siteUrl} />
            </li>
          );
        })}
      </ul>

      {visibles.length === 0 && (
        <p className="rounded-2xl border border-dashed border-black/20 bg-white px-6 py-10 text-center text-sm text-black/60">
          Ninguna referencia coincide con los filtros.
        </p>
      )}

      {/* Barra de guardado: aparece solo cuando hay cambios */}
      {cambiadas.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-black/10 bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <p className="text-sm font-semibold">
              {cambiadas.length} {cambiadas.length === 1 ? "referencia modificada" : "referencias modificadas"}
            </p>
            <div className="flex gap-2">
              <button type="button" className={btnPanelSecundario} onClick={() => setBorradores({})} disabled={pendiente}>
                Descartar
              </button>
              <button type="button" className={btnPanelPrimario} onClick={guardar} disabled={pendiente}>
                {pendiente && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
                Guardar cambios
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MenuReferencia({ producto, siteUrl }: { producto: FilaRapida; siteUrl: string }) {
  const [pendiente, startTransition] = useTransition();
  const ref = aReferenciaMensaje(producto, siteUrl);
  const item = "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-black/5";

  return (
    <details className="relative col-start-2 row-start-1 justify-self-end lg:col-start-auto lg:row-start-auto">
      <summary
        className="grid size-10 cursor-pointer list-none place-items-center rounded-lg border border-black/10 hover:border-black/30"
        aria-label={`Más acciones para ${producto.nombre}`}
      >
        {pendiente ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <MoreHorizontal className="size-4" aria-hidden />}
      </summary>
      <div className="absolute right-0 z-10 mt-1 w-60 rounded-xl border border-black/10 bg-white p-1.5 shadow-lg">
        <Link href={`/admin/productos/${producto.id}`} className={item}>
          <Pencil className="size-4" aria-hidden />
          Editar foto, tallas y curvas
        </Link>
        <Link href={`/admin/productos/nuevo?base=${producto.id}`} className={item}>
          <Copy className="size-4" aria-hidden />
          Crear otra parecida
        </Link>
        <a href={linkOfrecerReferencia(ref)} target="_blank" rel="noopener noreferrer" className={item}>
          <Send className="size-4 text-emerald-700" aria-hidden />
          Ofrecer a clientes (difusión)
        </a>
        <a href={linkBuscarReferencia(ref)} target="_blank" rel="noopener noreferrer" className={item}>
          <Megaphone className="size-4 text-emerald-700" aria-hidden />
          Buscar en grupos de bodegas
        </a>
        <button
          type="button"
          className={cx(item, "text-red-700")}
          disabled={pendiente}
          onClick={() => {
            const aviso =
              producto.lineasPedido > 0
                ? `¿Eliminar "${producto.nombre}"? Aparece en pedidos: el historial se conserva, pero si solo se agotó es mejor ocultarla.`
                : `¿Eliminar "${producto.nombre}"? No se puede deshacer.`;
            if (!window.confirm(aviso)) return;
            startTransition(async () => {
              const r = await eliminarProducto(producto.id);
              if (!r.ok) window.alert(r.error);
            });
          }}
        >
          <Trash2 className="size-4" aria-hidden />
          Eliminar
        </button>
      </div>
    </details>
  );
}
