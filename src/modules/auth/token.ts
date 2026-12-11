/**
 * Firma y verificación del token de sesión (JWT HS256 con `jose`).
 * Sin `next/headers`: lo usan tanto el proxy (lee request.cookies) como el servidor.
 */
import { jwtVerify, SignJWT } from "jose";

export const COOKIE_SESION = "tatts_admin";
export const DURACION_SESION_S = 60 * 60 * 24 * 7; // 7 días

const encoder = new TextEncoder();

/**
 * Huella de la contraseña dentro del token: si se cambia ADMIN_PASSWORD,
 * todas las sesiones abiertas quedan inválidas automáticamente.
 */
async function huellaClave(password: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(`tatts:${password}`));
  // Hex sin Buffer: funciona igual en Node y en runtimes tipo edge.
  return Array.from(new Uint8Array(digest).slice(0, 12), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function firmarSesion(secret: string, password: string): Promise<string> {
  return new SignJWT({ rol: "admin", pv: await huellaClave(password) })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("admin")
    .setIssuedAt()
    .setExpirationTime(`${DURACION_SESION_S}s`)
    .sign(encoder.encode(secret));
}

export async function verificarSesion(
  token: string | undefined,
  secret: string,
  password: string,
): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, encoder.encode(secret), { algorithms: ["HS256"] });
    return payload.rol === "admin" && payload.pv === (await huellaClave(password));
  } catch {
    return false;
  }
}
