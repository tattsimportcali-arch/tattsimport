"use client";

import { useEffect } from "react";
import { MessageCircle } from "lucide-react";
import { btnWhatsApp, cx } from "@/components/ui/estilos";

/**
 * Abre WhatsApp automáticamente UNA vez por pedido (al llegar desde el carrito) y deja el
 * botón visible: si el navegador bloquea la redirección, o la persona vuelve atrás, puede
 * abrirlo con un toque y no queda en un bucle de redirecciones.
 */
export function AbrirWhatsApp({ href, token, automatico }: { href: string; token: string; automatico: boolean }) {
  useEffect(() => {
    if (!automatico) return;
    const clave = `tatts:wa-abierto:${token}`;
    try {
      if (window.sessionStorage.getItem(clave)) return;
      window.sessionStorage.setItem(clave, "1");
    } catch {
      // Sin sessionStorage (modo privado estricto): igual se intenta una vez.
    }
    window.location.assign(href);
  }, [automatico, href, token]);

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cx(btnWhatsApp, "w-full py-4 text-lg")}>
      <MessageCircle className="size-6" aria-hidden />
      {automatico ? "Abrir WhatsApp" : "Escribir por WhatsApp sobre este pedido"}
    </a>
  );
}
