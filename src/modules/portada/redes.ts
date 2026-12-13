import "server-only";
import { getEnv } from "@/config/env";
import { waMe } from "@/modules/whatsapp/builders";

export type NombreRed = "Instagram" | "TikTok" | "WhatsApp";
export type Red = { nombre: NombreRed; href: string };

/** Redes configuradas (Instagram y TikTok son opcionales; WhatsApp siempre está). */
export function redesSociales(): Red[] {
  const env = getEnv();
  const redes: Red[] = [];
  if (env.INSTAGRAM_URL) redes.push({ nombre: "Instagram", href: env.INSTAGRAM_URL });
  if (env.TIKTOK_URL) redes.push({ nombre: "TikTok", href: env.TIKTOK_URL });
  redes.push({ nombre: "WhatsApp", href: waMe(env.WHATSAPP_PEDIDOS, "¡Hola Tatts Import! Tengo una pregunta.") });
  return redes;
}

export function enlaceNovedades(): string {
  return waMe(getEnv().WHATSAPP_PEDIDOS, "¡Hola Tatts Import! Quiero recibir sus novedades y ofertas.");
}
