"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { Camera, LoaderCircle, Wand2 } from "lucide-react";
import type { CategoriaCalzado } from "@/generated/prisma/enums";
import { btnPanelPrimario, btnPanelSecundario, campoPanel, cx } from "@/components/ui/estilos";
import { formatCOP, parsearPesos } from "@/lib/formato";
import { guardarProducto, type EstadoFormProducto } from "../actions";
import { CATEGORIA_INFO, CATEGORIAS, TALLAS_TIPICAS } from "../categorias";
import { curvaSugerida, TALLAS_POSIBLES, type Curva } from "../curvas";
import { PARES_POR_DOCENA } from "../modalidades";
import type { ProductoEditable } from "../queries";
import { EditorCurva } from "./EditorCurva";

const inicial: EstadoFormProducto = { mensaje: null, errores: {} };
/** Igual que en el servidor: Vercel no acepta solicitudes de más de 4.5 MB. */
const PESO_MAXIMO_FOTO = 3.8 * 1024 * 1024;
const TALLAS_INICIALES = [36, 37, 38, 39, 40, 41, 42, 43];

type Precios = Record<"precioUnidad" | "precioPar" | "precioDocena" | "precioCaja", string>;

const pesos = (n: number | null | undefined) => (n != null ? formatCOP(n).slice(1) : "");

/**
 * Comprime la foto en el navegador (máx. 1600 px, JPEG) antes de subirla:
 * una foto de celular de 8 MB queda en ~300 KB y sube rápido con datos móviles.
 * El servidor igual la vuelve a validar y a convertir a WebP.
 */
async function comprimirImagen(archivo: File): Promise<File> {
  const bitmap = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const ancho = Math.round(bitmap.width * escala);
  const alto = Math.round(bitmap.height * escala);
  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas no disponible");
  ctx.fillStyle = "#ffffff"; // PNG con transparencia → fondo blanco, no negro
  ctx.fillRect(0, 0, ancho, alto);
  ctx.drawImage(bitmap, 0, 0, ancho, alto);
  bitmap.close();
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
  if (!blob) throw new Error("No se pudo comprimir");
  return new File([blob], `${archivo.name.replace(/\.[^.]+$/, "") || "foto"}.jpg`, { type: "image/jpeg" });
}

/**
 * - `producto`: editar una referencia existente.
 * - `plantilla`: crear una nueva copiando categoría, tallas, curvas y precios de otra
 *   (para lo que llega en varios colores). Nombre, código y foto se dejan en blanco.
 */
export function ProductoForm({ producto, plantilla }: { producto?: ProductoEditable; plantilla?: ProductoEditable }) {
  const [estado, accion, pendiente] = useActionState(guardarProducto, inicial);
  const [, startTransition] = useTransition();
  const base = producto ?? plantilla;

  const [categoria, setCategoria] = useState<CategoriaCalzado | "">(base?.categoria ?? "");
  const [tallas, setTallas] = useState<number[]>(base?.tallas ?? TALLAS_INICIALES);
  const [paresPorCaja, setParesPorCaja] = useState<number>(base?.paresPorCaja ?? 24);
  const [curvaDocena, setCurvaDocena] = useState<Curva>(
    base?.curvaDocena ?? curvaSugerida(TALLAS_INICIALES, PARES_POR_DOCENA),
  );
  const [curvaCaja, setCurvaCaja] = useState<Curva>(base?.curvaCaja ?? curvaSugerida(TALLAS_INICIALES, 24));
  const [precios, setPrecios] = useState<Precios>({
    precioUnidad: pesos(base?.precioUnidad),
    precioPar: pesos(base?.precioPar),
    precioDocena: pesos(base?.precioDocena),
    precioCaja: pesos(base?.precioCaja),
  });
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(
    producto?.imagenId ? `/api/imagenes/${producto.imagenId}` : null,
  );
  const [comprimiendo, setComprimiendo] = useState(false);
  const [errorFoto, setErrorFoto] = useState<string | null>(null);

  const e = estado.errores;
  const vendeDocena = parsearPesos(precios.precioDocena) != null;
  const vendeCaja = parsearPesos(precios.precioCaja) != null;

  function aplicarTallas(nuevas: number[]) {
    setTallas(nuevas);
    // Al cambiar las tallas, las curvas vuelven a la sugerida para que siempre cuadren.
    setCurvaDocena(curvaSugerida(nuevas, PARES_POR_DOCENA));
    setCurvaCaja(curvaSugerida(nuevas, paresPorCaja));
  }

  function alternarTalla(t: number) {
    aplicarTallas(tallas.includes(t) ? tallas.filter((x) => x !== t) : [...tallas, t].sort((a, b) => a - b));
  }

  const tipicas = categoria ? TALLAS_TIPICAS[categoria] : null;
  const usaTipicas = tipicas != null && tipicas.join() === tallas.join();

  function cambiarParesCaja(valor: string) {
    const n = Number.parseInt(valor, 10);
    if (!Number.isFinite(n)) return;
    const acotado = Math.max(2, Math.min(120, n));
    setParesPorCaja(acotado);
    setCurvaCaja(curvaSugerida(tallas, acotado));
  }

  async function alElegirFoto(ev: React.ChangeEvent<HTMLInputElement>) {
    const input = ev.currentTarget;
    const archivo = input.files?.[0];
    if (!archivo) return;
    setComprimiendo(true);
    setErrorFoto(null);
    let final = archivo;
    try {
      final = await comprimirImagen(archivo);
      const dt = new DataTransfer();
      dt.items.add(final);
      input.files = dt.files;
    } catch {
      // Formato que el navegador no sabe abrir: se sube tal cual y el servidor decide.
    } finally {
      setComprimiendo(false);
    }
    if (final.size > PESO_MAXIMO_FOTO) {
      input.value = "";
      setErrorFoto("La foto pesa más de 4 MB. Tómala de nuevo o recórtala antes de subirla.");
      return;
    }
    setVistaPrevia(URL.createObjectURL(final));
  }

  function enviar(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const boton = (ev.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const fd = new FormData(ev.currentTarget);
    fd.set("intencion", boton?.value === "otra" ? "otra" : "guardar");
    // Llamar la acción así (y no con <form action>) evita que React limpie el formulario
    // cuando el servidor devuelve errores de validación.
    startTransition(() => accion(fd));
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-5 pb-24" noValidate>
      {producto && <input type="hidden" name="id" value={producto.id} />}
      <input type="hidden" name="curvaDocena" value={JSON.stringify(curvaDocena)} />
      <input type="hidden" name="curvaCaja" value={JSON.stringify(curvaCaja)} />

      {estado.mensaje && (
        <p role="alert" className="rounded-xl border border-red-700/20 bg-red-50 px-4 py-2.5 text-sm text-red-800">
          {estado.mensaje}
        </p>
      )}

      <Bloque titulo="Foto">
        <div className="flex items-center gap-4">
          <div className="relative grid size-32 shrink-0 place-items-center overflow-hidden rounded-xl border border-black/10 bg-[#ecebe7]">
            {vistaPrevia ? (
              // Vista previa local (blob:) o la foto actual: no pasa por el optimizador.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={vistaPrevia} alt="" className="size-full object-contain" />
            ) : (
              <Camera className="size-8 text-black/30" aria-hidden />
            )}
            {comprimiendo && (
              <span className="absolute inset-0 grid place-items-center bg-white/70">
                <LoaderCircle className="size-6 animate-spin" aria-hidden />
              </span>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <label className={cx(btnPanelSecundario, "cursor-pointer")}>
              <Camera className="size-4" aria-hidden />
              {vistaPrevia ? "Cambiar foto" : "Elegir foto"}
              <input
                type="file"
                name="imagen"
                accept="image/*"
                onChange={alElegirFoto}
                className="sr-only"
                aria-invalid={e.imagen ? true : undefined}
              />
            </label>
            <p className="text-xs text-black/55">Se comprime en tu celular antes de subir.</p>
            <MensajeError mensaje={errorFoto ?? e.imagen} />
          </div>
        </div>
      </Bloque>

      <Bloque titulo="Referencia">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Nombre" error={e.nombre} id="nombre">
            <input id="nombre" name="nombre" defaultValue={producto?.nombre} maxLength={80} className={campoPanel} required autoFocus={!!plantilla} />
          </Campo>
          <Campo etiqueta="Código de referencia" error={e.referencia} id="referencia" ayuda="Ej: TI-1001">
            <input
              id="referencia"
              name="referencia"
              defaultValue={producto?.referencia}
              maxLength={30}
              autoCapitalize="characters"
              className={cx(campoPanel, "uppercase")}
              required
            />
          </Campo>
          <Campo etiqueta="Categoría" error={e.categoria} id="categoria">
            <select
              id="categoria"
              name="categoria"
              value={categoria}
              onChange={(ev) => setCategoria(ev.target.value as CategoriaCalzado | "")}
              className={campoPanel}
              required
            >
              <option value="" disabled>
                Elige una
              </option>
              {CATEGORIAS.map((c) => (
                <option key={c} value={c}>
                  {CATEGORIA_INFO[c].etiqueta}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Descripción (opcional)" error={e.descripcion} id="descripcion" className="sm:col-span-2">
            <textarea
              id="descripcion"
              name="descripcion"
              defaultValue={base?.descripcion ?? ""}
              rows={3}
              maxLength={600}
              className={cx(campoPanel, "resize-y")}
            />
          </Campo>
        </div>
      </Bloque>

      <Bloque titulo="Precios por modalidad" ayuda="En pesos. Deja vacía la modalidad que no vendas.">
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoPrecio nombre="precioUnidad" etiqueta="Unidad" precios={precios} setPrecios={setPrecios} error={e.precioUnidad} />
          <CampoPrecio nombre="precioPar" etiqueta="Par" precios={precios} setPrecios={setPrecios} error={e.precioPar} />
          <CampoPrecio
            nombre="precioDocena"
            etiqueta={`Docena (${PARES_POR_DOCENA} pares), precio total`}
            precios={precios}
            setPrecios={setPrecios}
            error={e.precioDocena}
            pares={PARES_POR_DOCENA}
          />
          <div className="grid grid-cols-[1fr_6.5rem] gap-2">
            <CampoPrecio
              nombre="precioCaja"
              etiqueta="Caja, precio total"
              precios={precios}
              setPrecios={setPrecios}
              error={e.precioCaja}
              pares={paresPorCaja}
            />
            <Campo etiqueta="Pares" error={e.paresPorCaja} id="paresPorCaja">
              <input
                id="paresPorCaja"
                name="paresPorCaja"
                type="number"
                inputMode="numeric"
                min={2}
                max={120}
                value={paresPorCaja}
                onChange={(ev) => cambiarParesCaja(ev.target.value)}
                className={cx(campoPanel, "tabular-nums")}
              />
            </Campo>
          </div>
        </div>
        <MensajeError mensaje={e.precios} />
      </Bloque>

      <Bloque titulo="Tallas disponibles" ayuda="Toca para activar o quitar.">
        {tipicas && !usaTipicas && categoria && (
          <button
            type="button"
            onClick={() => aplicarTallas(tipicas)}
            className={cx(btnPanelSecundario, "mb-3 py-1.5")}
          >
            <Wand2 className="size-4" aria-hidden />
            Usar tallas típicas de {CATEGORIA_INFO[categoria].etiqueta}: {tipicas[0]} a {tipicas[tipicas.length - 1]}
          </button>
        )}
        <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(14,minmax(0,1fr))]">
          {TALLAS_POSIBLES.map((t) => (
            <label
              key={t}
              className={cx(
                "grid h-10 cursor-pointer place-items-center rounded-lg border text-sm font-bold tabular-nums",
                tallas.includes(t) ? "border-black bg-tinta text-white" : "border-black/15 bg-white text-black/60",
              )}
            >
              <input
                type="checkbox"
                name="tallas"
                value={t}
                checked={tallas.includes(t)}
                onChange={() => alternarTalla(t)}
                className="sr-only"
              />
              {t}
            </label>
          ))}
        </div>
        <MensajeError mensaje={e.tallas} />
      </Bloque>

      {(vendeDocena || vendeCaja) && tallas.length > 0 && (
        <Bloque titulo="Curvas por defecto" ayuda="Es la que verá el cliente al pedir por docena o caja (la puede ajustar).">
          <div className="grid gap-6 lg:grid-cols-2">
            {vendeDocena && (
              <div>
                <EditorCurva
                  tallas={tallas}
                  valor={curvaDocena}
                  onChange={setCurvaDocena}
                  total={PARES_POR_DOCENA}
                  tema="panel"
                  titulo="Curva de la docena"
                />
                <MensajeError mensaje={e.curvaDocena} />
              </div>
            )}
            {vendeCaja && (
              <div>
                <EditorCurva
                  tallas={tallas}
                  valor={curvaCaja}
                  onChange={setCurvaCaja}
                  total={paresPorCaja}
                  tema="panel"
                  titulo={`Curva de la caja (${paresPorCaja} pares)`}
                />
                <MensajeError mensaje={e.curvaCaja} />
              </div>
            )}
          </div>
        </Bloque>
      )}

      <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-black/10 bg-white p-4">
        <input type="checkbox" name="activo" defaultChecked={producto?.activo ?? true} className="size-5 accent-black" />
        <span>
          <span className="block font-semibold">Visible en la tienda</span>
          <span className="text-sm text-black/55">Desactívalo para dejar de venderla sin borrarla.</span>
        </span>
      </label>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-black/10 bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-end gap-2">
          <Link href="/admin/productos" className={cx(btnPanelSecundario, "mr-auto")}>
            Cancelar
          </Link>
          {!producto && (
            <button type="submit" name="intencion" value="otra" className={btnPanelSecundario} disabled={pendiente || comprimiendo}>
              Guardar y crear otra
            </button>
          )}
          <button type="submit" name="intencion" value="guardar" className={cx(btnPanelPrimario, "min-w-36")} disabled={pendiente || comprimiendo}>
            {pendiente && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
            {pendiente ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Bloque({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
      <h2 className="text-base font-bold">{titulo}</h2>
      {ayuda && <p className="mt-0.5 text-sm text-black/55">{ayuda}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Campo({
  etiqueta,
  error,
  id,
  ayuda,
  className,
  children,
}: {
  etiqueta: string;
  error?: string;
  id: string;
  ayuda?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {etiqueta}
        {ayuda && <span className="ml-1.5 font-normal text-black/45">{ayuda}</span>}
      </label>
      {children}
      <MensajeError mensaje={error} />
    </div>
  );
}

function CampoPrecio({
  nombre,
  etiqueta,
  precios,
  setPrecios,
  error,
  pares,
}: {
  nombre: keyof Precios;
  etiqueta: string;
  precios: Precios;
  setPrecios: React.Dispatch<React.SetStateAction<Precios>>;
  error?: string;
  pares?: number;
}) {
  const valor = parsearPesos(precios[nombre]);
  return (
    <Campo etiqueta={etiqueta} error={error} id={nombre}>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-black/45">$</span>
        <input
          id={nombre}
          name={nombre}
          inputMode="numeric"
          autoComplete="off"
          value={precios[nombre]}
          onChange={(ev) => setPrecios((p) => ({ ...p, [nombre]: ev.target.value }))}
          onBlur={() => setPrecios((p) => ({ ...p, [nombre]: pesos(parsearPesos(p[nombre])) }))}
          placeholder="No se vende"
          className={cx(campoPanel, "pl-7 font-semibold tabular-nums")}
        />
      </div>
      {pares && valor != null && (
        <p className="text-xs text-black/55">Sale a {formatCOP(Math.round(valor / pares))} el par</p>
      )}
    </Campo>
  );
}

function MensajeError({ mensaje }: { mensaje?: string }) {
  if (!mensaje) return null;
  return <p className="mt-1 text-sm text-red-700">{mensaje}</p>;
}
