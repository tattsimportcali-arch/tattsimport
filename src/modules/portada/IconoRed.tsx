import { Camera, MessageCircle, Music2 } from "lucide-react";
import type { NombreRed } from "./redes";

/** Iconos genéricos (sin logos de marca): cámara para Instagram, nota musical para TikTok. */
export function IconoRed({ nombre, className }: { nombre: NombreRed; className?: string }) {
  const Icono = nombre === "Instagram" ? Camera : nombre === "TikTok" ? Music2 : MessageCircle;
  return <Icono className={className} aria-hidden />;
}
