"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { cx } from "@/components/ui/estilos";
import { CLAVE_TEMA, type Tema } from "./tema";

const EVENTO = "tatts:tema";

function leerTema(): Tema {
  return document.documentElement.dataset.tema === "oscuro" ? "oscuro" : "claro";
}

function suscribir(avisar: () => void) {
  window.addEventListener(EVENTO, avisar);
  return () => window.removeEventListener(EVENTO, avisar);
}

function aplicarTema(tema: Tema) {
  document.documentElement.dataset.tema = tema;
  try {
    window.localStorage.setItem(CLAVE_TEMA, tema);
  } catch {
    // Sin localStorage (modo privado estricto): el cambio dura mientras la página esté abierta.
  }
  window.dispatchEvent(new Event(EVENTO));
}

/** Botón sol / luna. En el servidor se asume claro; al hidratar toma el modo real. */
export function BotonTema({ className }: { className?: string }) {
  const tema = useSyncExternalStore(suscribir, leerTema, () => "claro" as Tema);
  const siguiente: Tema = tema === "oscuro" ? "claro" : "oscuro";
  return (
    <button
      type="button"
      onClick={() => aplicarTema(siguiente)}
      aria-label={siguiente === "oscuro" ? "Cambiar a modo oscuro" : "Cambiar a modo claro"}
      title={siguiente === "oscuro" ? "Modo oscuro" : "Modo claro"}
      className={cx(
        "grid size-11 place-items-center rounded-full bg-realce text-texto transition-colors hover:bg-linea-fuerte",
        className,
      )}
    >
      {tema === "oscuro" ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
    </button>
  );
}
