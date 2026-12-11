"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getEnv } from "@/config/env";
import { abrirSesion, cerrarSesionActual } from "./session";

export type EstadoLogin = { error: string | null };

// Límite de intentos en memoria. Sirve en un servidor/VPS de una sola instancia;
// en serverless cada instancia tiene su propio contador (para eso: Redis/Upstash).
const INTENTOS_MAX = 5;
const VENTANA_MS = 15 * 60 * 1000;
const intentos = new Map<string, { n: number; desde: number }>();

function bloqueado(ip: string): boolean {
  const ahora = Date.now();
  const r = intentos.get(ip);
  if (!r || ahora - r.desde > VENTANA_MS) return false;
  return r.n >= INTENTOS_MAX;
}

function registrarFallo(ip: string): void {
  const ahora = Date.now();
  const r = intentos.get(ip);
  if (!r || ahora - r.desde > VENTANA_MS) intentos.set(ip, { n: 1, desde: ahora });
  else r.n++;
}

/** Comparación en tiempo constante (hash previo para igualar longitudes). */
function claveCorrecta(recibida: string, esperada: string): boolean {
  const a = createHash("sha256").update(recibida).digest();
  const b = createHash("sha256").update(esperada).digest();
  return timingSafeEqual(a, b);
}

/** Solo rutas internas del panel: evita redirecciones abiertas (?next=https://malo.com). */
function destinoSeguro(valor: FormDataEntryValue | null): string {
  const s = typeof valor === "string" ? valor : "";
  return s.startsWith("/admin") && !s.startsWith("//") ? s : "/admin";
}

export async function iniciarSesion(_prev: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";

  if (bloqueado(ip)) {
    return { error: "Demasiados intentos. Espera 15 minutos e intenta de nuevo." };
  }

  const password = formData.get("password");
  if (typeof password !== "string" || !claveCorrecta(password, getEnv().ADMIN_PASSWORD)) {
    registrarFallo(ip);
    await new Promise((r) => setTimeout(r, 400)); // frena ataques de fuerza bruta
    return { error: "Contraseña incorrecta" };
  }

  intentos.delete(ip);
  await abrirSesion();
  redirect(destinoSeguro(formData.get("next")));
}

export async function cerrarSesion(): Promise<void> {
  await cerrarSesionActual();
  redirect("/login");
}
