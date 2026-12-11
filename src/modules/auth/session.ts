import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getEnv } from "@/config/env";
import { COOKIE_SESION, DURACION_SESION_S, firmarSesion, verificarSesion } from "./token";

export async function abrirSesion(): Promise<void> {
  const { AUTH_SECRET, ADMIN_PASSWORD } = getEnv();
  const token = await firmarSesion(AUTH_SECRET, ADMIN_PASSWORD);
  (await cookies()).set(COOKIE_SESION, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_SESION_S,
  });
}

export async function cerrarSesionActual(): Promise<void> {
  (await cookies()).delete(COOKIE_SESION);
}

export async function haySesion(): Promise<boolean> {
  // Primero la cookie (dato de la solicitud): así esta lectura nunca corre durante
  // el prerender de la build, que no tiene por qué conocer los secretos.
  const token = (await cookies()).get(COOKIE_SESION)?.value;
  if (!token) return false;
  const { AUTH_SECRET, ADMIN_PASSWORD } = getEnv();
  return verificarSesion(token, AUTH_SECRET, ADMIN_PASSWORD);
}

/**
 * Para Server Actions del panel. Las Server Actions son endpoints POST públicos:
 * el proxy NO las protege por sí solo, así que cada acción verifica la sesión.
 */
export async function exigirAdmin(): Promise<void> {
  if (!(await haySesion())) {
    throw new Error("No autorizado");
  }
}

/** Para páginas del panel: si no hay sesión, al login. */
export async function exigirAdminPagina(destino = "/admin"): Promise<void> {
  if (!(await haySesion())) {
    redirect(`/login?next=${encodeURIComponent(destino)}`);
  }
}
