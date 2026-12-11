/**
 * Build en Vercel: aplica las migraciones pendientes y luego compila.
 *
 * Por seguridad, las migraciones solo corren en deploys de PRODUCCIÓN. Un deploy de
 * preview (rama o pull request) normalmente apunta a la MISMA base de datos que producción:
 * si migrara, cambiaría la base real antes de publicar.
 *
 * Si activaste en Neon las ramas de base de datos por cada preview, cada preview tiene su
 * propia copia: ahí sí puedes migrar poniendo MIGRAR_EN_PREVIEW=1 en las variables de Preview.
 */
import { execSync } from "node:child_process";

const entorno = process.env.VERCEL_TARGET_ENV ?? process.env.VERCEL_ENV ?? "local";
const migrar = entorno === "production" || process.env.MIGRAR_EN_PREVIEW === "1";
const correr = (comando) => execSync(comando, { stdio: "inherit" });

function fallar(mensaje) {
  console.error(`\n✖ ${mensaje}\n`);
  process.exit(1);
}

if (migrar) {
  const directa = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "";
  if (!directa) {
    fallar("Falta la base de datos. Conecta Neon en Vercel (Storage) o agrega DATABASE_URL en Settings → Environment Variables.");
  }
  // La conexión "pooled" de Neon pasa por PgBouncer y no sirve para migrar: mejor un error claro
  // ahora que un fallo raro de Prisma a mitad del deploy.
  if (!process.env.DATABASE_URL_UNPOOLED && /-pooler\./.test(directa)) {
    fallar("Las migraciones necesitan la conexión directa de Neon (la que no tiene \"-pooler\"). Agrégala como DATABASE_URL_UNPOOLED.");
  }
  console.log(`▶ Aplicando migraciones (${entorno})…`);
  correr("npx prisma migrate deploy");
} else {
  console.log(`▶ Deploy "${entorno}": sin migraciones (ver scripts/vercel-build.mjs).`);
}

correr("npm run build");
