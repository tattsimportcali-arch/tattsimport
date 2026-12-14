"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus } from "lucide-react";
import { Contador } from "@/components/ui/Contador";
import { btnOro, cx } from "@/components/ui/estilos";
import { formatCOP } from "@/lib/formato";
import { agregarAlCarrito } from "@/modules/cart/store";
import { abrirCarrito } from "@/modules/cart/drawer";
import { limpiarCurva, validarCurva, type Curva } from "../curvas";
import {
  MODALIDAD_INFO,
  modalidadesDisponibles,
  type Modalidad,
  paresPorPaquete,
  precioModalidad,
  precioPorPar,
} from "../modalidades";
import type { ProductoCatalogo } from "../queries";
import { EditorCurva } from "./EditorCurva";

type Props = {
  producto: ProductoCatalogo;
  modalidadInicial?: Modalidad;
  /** "tarjeta": compacto para la grilla. "pagina": con cantidad y curva editable. */
  variante?: "tarjeta" | "pagina";
};

/**
 * Se elige la modalidad en la misma tarjeta y el precio cambia al instante.
 * Par (al detal) pide talla; Docena y Caja van con la curva estándar de la referencia
 * (en la página del producto se puede ajustar).
 */
export function SelectorCompra({ producto, modalidadInicial, variante = "tarjeta" }: Props) {
  const disponibles = modalidadesDisponibles(producto);
  const [modalidad, setModalidad] = useState<Modalidad | undefined>(
    modalidadInicial && disponibles.includes(modalidadInicial) ? modalidadInicial : disponibles[0],
  );
  const [talla, setTalla] = useState<string>("");
  const [cantidad, setCantidad] = useState(1);
  const [curvas, setCurvas] = useState<Record<"DOCENA" | "CAJA", Curva>>({
    DOCENA: producto.curvaDocena,
    CAJA: producto.curvaCaja,
  });
  const [avisoTalla, setAvisoTalla] = useState(false);
  const [agregado, setAgregado] = useState(false);
  const selectTalla = useRef<HTMLSelectElement>(null);

  // El "Agregado ✓" vuelve a "Agregar" después de un momento.
  useEffect(() => {
    if (!agregado) return;
    const t = setTimeout(() => setAgregado(false), 1600);
    return () => clearTimeout(t);
  }, [agregado]);

  if (!modalidad) return <p className="text-xs text-suave">Sin precios publicados</p>;

  const info = MODALIDAD_INFO[modalidad];
  const precio = precioModalidad(producto, modalidad) ?? 0;
  const porPaquete = paresPorPaquete(producto, modalidad);
  const porPar = precioPorPar(producto, modalidad);
  const curva = modalidad === "DOCENA" || modalidad === "CAJA" ? curvas[modalidad] : null;
  const errorCurva = curva ? validarCurva(curva, producto.tallas, porPaquete) : null;
  const esPagina = variante === "pagina";
  const idBase = `${variante}-${producto.id}`;

  function agregar() {
    if (!modalidad) return;
    if (!info.porCurva && !talla) {
      setAvisoTalla(true);
      selectTalla.current?.focus();
      return;
    }
    if (info.porCurva && errorCurva) return;
    agregarAlCarrito({
      productoId: producto.id,
      slug: producto.slug,
      nombre: producto.nombre,
      referencia: producto.referencia,
      imagenId: producto.imagenId,
      modalidad,
      talla: info.porCurva ? null : Number(talla),
      curva: info.porCurva && curva ? limpiarCurva(curva) : null,
      cantidad,
      precioUnitario: precio,
      paresPorPaquete: porPaquete,
    });
    setAgregado(true);
    setCantidad(1);
    if (esPagina) abrirCarrito();
  }

  return (
    <div className={cx("flex flex-col", esPagina ? "gap-5" : "gap-2.5")}>
      {/* Modalidad: solo si hay algo que elegir (con un único precio basta la etiqueta de abajo) */}
      {disponibles.length > 1 && (
        <fieldset>
          <legend className={esPagina ? "mb-2 text-sm font-semibold" : "sr-only"}>Modalidad de compra</legend>
          <div className={cx("grid gap-1.5", esPagina && disponibles.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
            {disponibles.map((m) => (
              <label
                key={m}
                className={cx(
                  "flex cursor-pointer items-center justify-center rounded-lg border-2 font-semibold transition-colors",
                  esPagina ? "flex-col gap-0.5 py-2.5 text-sm" : "h-9 text-[13px]",
                  m === modalidad
                    ? "border-oro bg-oro text-black"
                    : "border-linea-fuerte text-texto hover:border-texto/40",
                )}
              >
                <input
                  type="radio"
                  name={`modalidad-${idBase}`}
                  value={m}
                  checked={m === modalidad}
                  onChange={() => {
                    setModalidad(m);
                    setAvisoTalla(false);
                  }}
                  className="sr-only"
                />
                {MODALIDAD_INFO[m].etiqueta}
                {esPagina && (
                  <span className={cx("text-xs font-bold tabular-nums", m === modalidad ? "text-black/75" : "text-suave")}>
                    {formatCOP(precioModalidad(producto, m) ?? 0)}
                  </span>
                )}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {/* Precio al instante */}
      <div aria-live="polite">
        <span
          className={cx(
            "sticker oro-metal cifra inline-block rounded-md px-2 py-0.5",
            esPagina ? "text-3xl" : "text-lg",
          )}
        >
          {formatCOP(precio)}
        </span>
        <p className="mt-1 text-xs text-suave">
          {modalidad === "DOCENA" && <>12 pares, {formatCOP(porPar ?? 0)} el par</>}
          {modalidad === "CAJA" && (
            <>
              {porPaquete} pares, {formatCOP(porPar ?? 0)} el par
            </>
          )}
          {!info.porCurva && <>Precio por {info.etiqueta.toLowerCase()}</>}
        </p>
      </div>

      {/* Talla (par) o curva (docena / caja) */}
      {!info.porCurva ? (
        <div>
          <label htmlFor={`talla-${idBase}`} className={esPagina ? "mb-1.5 block text-sm font-semibold" : "sr-only"}>
            Talla
          </label>
          <select
            id={`talla-${idBase}`}
            ref={selectTalla}
            value={talla}
            onChange={(e) => {
              setTalla(e.target.value);
              setAvisoTalla(false);
            }}
            aria-invalid={avisoTalla || undefined}
            className={cx(
              "w-full rounded-lg border-2 bg-fondo px-2.5 font-semibold text-texto focus:border-oro focus:outline-none",
              esPagina ? "h-12" : "h-10 text-sm",
              avisoTalla ? "border-red-500" : "border-linea-fuerte",
            )}
          >
            <option value="" disabled>
              Elige talla
            </option>
            {producto.tallas.map((t) => (
              <option key={t} value={t}>
                Talla {t}
              </option>
            ))}
          </select>
          {avisoTalla && <p className="mt-1 text-xs font-semibold text-red-600 oscuro:text-red-300">Elige una talla</p>}
        </div>
      ) : esPagina && curva ? (
        <EditorCurva
          tallas={producto.tallas}
          valor={curva}
          base={modalidad === "DOCENA" ? producto.curvaDocena : producto.curvaCaja}
          total={porPaquete}
          onChange={(c) => setCurvas((prev) => ({ ...prev, [modalidad]: c }))}
          titulo={`Curva por ${modalidad === "DOCENA" ? "docena" : "caja"}`}
        />
      ) : (
        <p className="text-xs text-suave">
          Curva surtida, tallas {producto.tallas[0]} a {producto.tallas[producto.tallas.length - 1]}
        </p>
      )}

      {esPagina && (
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-semibold">Cantidad de {info.plural.toLowerCase()}</span>
          <Contador valor={cantidad} onChange={setCantidad} min={1} max={500} etiqueta="cantidad" />
        </div>
      )}

      <button
        type="button"
        onClick={agregar}
        disabled={info.porCurva && errorCurva != null}
        className={cx(btnOro, "w-full", esPagina ? "py-3.5 text-base" : "px-3 py-2.5 text-sm")}
      >
        {agregado ? (
          <>
            <Check className="size-4" strokeWidth={3} aria-hidden />
            Agregado
          </>
        ) : (
          <>
            <Plus className="size-4" strokeWidth={3} aria-hidden />
            {esPagina ? `Agregar al carrito: ${formatCOP(precio * cantidad)}` : "Agregar"}
          </>
        )}
      </button>
    </div>
  );
}
