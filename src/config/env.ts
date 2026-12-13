import "server-only";
import { z } from "zod";
import { urlDelSitio } from "./sitio";

/**
 * Variables de entorno del servidor, validadas UNA vez y de forma perezosa.
 * Perezosa a propósito: `next build` importa módulos para prerenderizar y no debe
 * romperse si la build corre sin secretos (Docker/CI). Falla rápido en el primer uso real.
 */
const celularCO = z
  .string()
  .trim()
  .regex(/^57\d{10}$/, "Debe ir con indicativo y sin '+', ej: 573001234567");

/** URL opcional: vacía o ausente = no se muestra (p. ej. redes que aún no existen). */
const urlOpcional = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
  z.url().optional(),
);

const schema = z.object({
  DATABASE_URL: z.url(),
  SITE_URL: z.url(),

  ADMIN_PASSWORD: z.string().min(10, "ADMIN_PASSWORD debe tener al menos 10 caracteres"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET debe tener al menos 32 caracteres"),

  /** WhatsApp oficial de Pedidos de Tatts Import (con indicativo, sin "+"). */
  WHATSAPP_PEDIDOS: celularCO,

  /** Redes de la tienda (opcionales): si no están, su icono no aparece. */
  INSTAGRAM_URL: urlOpcional,
  TIKTOK_URL: urlOpcional,
});

export type ServerEnv = z.infer<typeof schema>;

let cache: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (cache) return cache;
  const parsed = schema.safeParse({ ...process.env, SITE_URL: urlDelSitio() });
  if (!parsed.success) {
    const detalle = parsed.error.issues
      .map((i) => `  • ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Variables de entorno inválidas:\n${detalle}`);
  }
  cache = parsed.data;
  return cache;
}
