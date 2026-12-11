/**
 * URL pública de la tienda. Sin "server-only" ni validación: la usan también los
 * metadatos del layout, que se evalúan durante la build.
 *
 * Orden: SITE_URL explícita → dominio de producción que Vercel expone automáticamente
 * (VERCEL_PROJECT_PRODUCTION_URL) → URL del deploy (previews) → localhost.
 */
export function urlDelSitio(): string {
  const explicita = process.env.SITE_URL?.trim();
  if (explicita) return explicita.replace(/\/+$/, "");
  const produccion = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (process.env.VERCEL_ENV === "production" && produccion) return `https://${produccion}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  if (produccion) return `https://${produccion}`;
  return "http://localhost:3000";
}
