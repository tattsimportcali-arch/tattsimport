"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { LoaderCircle, MessageCircle, ShoppingBag, Trash2, X } from "lucide-react";
import { Contador } from "@/components/ui/Contador";
import { btnSecundario, btnWhatsApp, campoTienda, cx } from "@/components/ui/estilos";
import { formatCOP } from "@/lib/formato";
import { uuidV4 } from "@/lib/uuid";
import { crearPedido } from "@/modules/orders/actions";
import type { CampoCliente } from "@/modules/orders/schemas";
import { CurvaEtiqueta } from "@/modules/products/components/CurvaEtiqueta";
import { FotoProducto } from "@/modules/products/components/FotoProducto";
import { MODALIDAD_INFO } from "@/modules/products/modalidades";
import { CIUDADES_SUGERIDAS, TRANSPORTADORA_NOMBRE, TRANSPORTADORAS } from "@/modules/shared/colombia";
import { lineaModalidad } from "@/modules/whatsapp/builders";
import { cerrarCarrito, useCarritoAbierto } from "../drawer";
import {
  cambiarCantidad,
  quitarDelCarrito,
  useCarrito,
  useHidratado,
  vaciarCarrito,
  type LineaCarrito,
} from "../store";

/**
 * Carrito lateral (escritorio) / hoja inferior (celular) sobre <dialog> nativo:
 * foco atrapado, Escape para cerrar, accesible sin librerías.
 */
export function CarritoDrawer() {
  const abierto = useCarritoAbierto();
  const ref = useRef<HTMLDialogElement>(null);
  const hidratado = useHidratado();
  const { lineas, total, pares } = useCarrito();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      className="panel-carrito"
      aria-labelledby="titulo-carrito"
      onClose={cerrarCarrito}
      onClick={(e) => {
        if (e.target === e.currentTarget) cerrarCarrito(); // clic en el fondo oscuro
      }}
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-linea px-4 py-3">
          <div>
            <h2 id="titulo-carrito" className="font-display text-2xl leading-none">
              Tu pedido
            </h2>
            {lineas.length > 0 && (
              <p className="mt-1 text-xs text-suave">
                {lineas.length} {lineas.length === 1 ? "referencia" : "referencias"}, {pares} {pares === 1 ? "par" : "pares"}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={cerrarCarrito}
            className="grid size-10 place-items-center rounded-full bg-realce hover:bg-linea-fuerte"
            aria-label="Cerrar carrito"
          >
            <X className="size-5" aria-hidden />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain">
          {!hidratado ? null : lineas.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <ShoppingBag className="size-10 text-suave" aria-hidden />
              <p className="font-display text-xl">Tu carrito está vacío</p>
              <p className="text-sm text-suave">Elige modalidad y talla en el catálogo y toca Agregar.</p>
              <button type="button" className={cx(btnSecundario, "mt-2")} onClick={cerrarCarrito}>
                Ver catálogo
              </button>
            </div>
          ) : (
            <>
              <ul className="flex flex-col gap-2 p-3">
                {lineas.map((l) => (
                  <Linea key={l.clave} linea={l} />
                ))}
              </ul>
              <FormularioPedido total={total} lineas={lineas} />
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}

function Linea({ linea }: { linea: LineaCarrito }) {
  const porCurva = MODALIDAD_INFO[linea.modalidad].porCurva;
  return (
    <li className="flex gap-3 rounded-2xl border border-linea bg-superficie p-2.5">
      <FotoProducto imagenId={linea.imagenId} nombre={linea.nombre} sizes="64px" className="size-16 shrink-0 rounded-xl" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm leading-snug font-semibold">{linea.nombre}</p>
            <p className="text-xs text-suave">
              {lineaModalidad({
                modalidad: linea.modalidad,
                cantidad: linea.cantidad,
                paresTotales: linea.paresPorPaquete * linea.cantidad,
              })}
              {!porCurva && linea.talla != null && <>, talla {linea.talla}</>}
            </p>
          </div>
          <button
            type="button"
            onClick={() => quitarDelCarrito(linea.clave)}
            className="grid size-8 shrink-0 place-items-center rounded-full text-suave hover:bg-realce hover:text-red-600 oscuro:hover:text-red-300"
            aria-label={`Quitar ${linea.nombre}`}
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
        {porCurva && linea.curva && (
          <div className="overflow-x-auto">
            <CurvaEtiqueta curva={linea.curva} />
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <Contador
            valor={linea.cantidad}
            onChange={(n) => cambiarCantidad(linea.clave, n)}
            min={1}
            max={500}
            etiqueta={`cantidad de ${linea.nombre}`}
            tamano="sm"
          />
          <span className="font-bold tabular-nums">{formatCOP(linea.precioUnitario * linea.cantidad)}</span>
        </div>
      </div>
    </li>
  );
}

// ─── Datos del cliente y envío del pedido ──────────────────────────────────────

const CLAVE_CLIENTE = "tatts:cliente:v2";
type DatosCliente = Partial<Record<CampoCliente, string>>;

function leerClienteGuardado(): DatosCliente {
  try {
    return JSON.parse(window.localStorage.getItem(CLAVE_CLIENTE) ?? "{}") as DatosCliente;
  } catch {
    return {};
  }
}

function FormularioPedido({ total, lineas }: { total: number; lineas: LineaCarrito[] }) {
  const router = useRouter();
  // Solo se monta después de hidratar: leer localStorage aquí es seguro.
  const [guardado] = useState(leerClienteGuardado);
  const [clave] = useState(uuidV4); // misma clave en reintentos → no se duplica el pedido
  const [errores, setErrores] = useState<DatosCliente>({});
  const [error, setError] = useState<string | null>(null);
  const [pendiente, startTransition] = useTransition();
  const avisoError = useRef<HTMLParagraphElement>(null);

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const texto = (k: string) => String(fd.get(k) ?? "");
    const cliente = {
      nombre: texto("nombre"),
      telefono: texto("telefono"),
      ciudad: texto("ciudad"),
      transportadora: texto("transportadora"),
    };

    startTransition(async () => {
      const r = await crearPedido({
        claveIdempotencia: clave,
        sitioWeb: texto("sitioWeb"),
        cliente,
        items: lineas.map((l) => ({
          productoId: l.productoId,
          modalidad: l.modalidad,
          talla: l.talla,
          curva: l.curva,
          cantidad: l.cantidad,
        })),
      });
      if (!r.ok) {
        setErrores(r.errores ?? {});
        setError(r.error);
        requestAnimationFrame(() => avisoError.current?.focus());
        return;
      }
      try {
        window.localStorage.setItem(CLAVE_CLIENTE, JSON.stringify(cliente)); // para el próximo pedido
      } catch {}
      vaciarCarrito();
      cerrarCarrito();
      // La página del pedido abre WhatsApp sola (y deja un botón por si el navegador lo bloquea).
      router.push(`/pedido/${r.token}?wa=1`);
    });
  }

  const campo = (nombre: CampoCliente) => ({
    name: nombre,
    id: `c-${nombre}`,
    "aria-invalid": errores[nombre] ? true : undefined,
    "aria-describedby": errores[nombre] ? `e-${nombre}` : undefined,
  });

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-3.5 border-t border-linea p-4">
      <p className="text-sm font-semibold">Tus datos para atenderte por WhatsApp</p>

      <Campo etiqueta="Nombre completo" error={errores.nombre} nombre="nombre">
        <input {...campo("nombre")} defaultValue={guardado.nombre} autoComplete="name" className={campoTienda} />
      </Campo>
      <Campo etiqueta="Ciudad de destino" error={errores.ciudad} nombre="ciudad">
        <input
          {...campo("ciudad")}
          defaultValue={guardado.ciudad}
          list="ciudades-colombia"
          autoComplete="address-level2"
          placeholder="Ej: Pasto"
          className={campoTienda}
        />
        <datalist id="ciudades-colombia">
          {CIUDADES_SUGERIDAS.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </Campo>
      <Campo etiqueta="Celular con WhatsApp" error={errores.telefono} nombre="telefono">
        <input
          {...campo("telefono")}
          defaultValue={guardado.telefono}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="300 123 4567"
          className={campoTienda}
        />
      </Campo>
      <Campo etiqueta="Transportadora (opcional)" error={errores.transportadora} nombre="transportadora">
        <select {...campo("transportadora")} defaultValue={guardado.transportadora ?? ""} className={campoTienda}>
          <option value="">Sin preferencia</option>
          {TRANSPORTADORAS.map((t) => (
            <option key={t} value={t}>
              {TRANSPORTADORA_NOMBRE[t]}
            </option>
          ))}
        </select>
      </Campo>

      {/* Honeypot: invisible para personas, los bots lo llenan. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Sitio web
          <input name="sitioWeb" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="mt-1 flex items-baseline justify-between">
        <span className="text-sm text-suave">Total estimado</span>
        <span className="cifra text-3xl">{formatCOP(total)}</span>
      </div>

      {error && (
        <p ref={avisoError} tabIndex={-1} role="alert" className="rounded-xl bg-red-500/10 px-3 py-2.5 text-sm font-semibold text-red-700 oscuro:text-red-300">
          {error}
        </p>
      )}

      <button type="submit" className={cx(btnWhatsApp, "w-full py-3.5 text-base")} disabled={pendiente}>
        {pendiente ? (
          <LoaderCircle className="size-5 animate-spin" aria-hidden />
        ) : (
          <MessageCircle className="size-5" aria-hidden />
        )}
        {pendiente ? "Guardando pedido…" : "Enviar Pedido por WhatsApp"}
      </button>
      <p className="pb-[env(safe-area-inset-bottom)] text-center text-xs text-suave">
        Guardamos tu pedido y se abre WhatsApp con el detalle para confirmar disponibilidad, pago y envío.
      </p>
    </form>
  );
}

function Campo({
  etiqueta,
  error,
  nombre,
  children,
}: {
  etiqueta: string;
  error?: string;
  nombre: CampoCliente;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`c-${nombre}`} className="text-sm font-semibold">
        {etiqueta}
      </label>
      {children}
      {error && (
        <p id={`e-${nombre}`} className="text-sm font-semibold text-red-600 oscuro:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
