import "server-only";
import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getEnv } from "@/config/env";

/**
 * Una sola instancia por proceso. En desarrollo el HMR re-evalúa módulos,
 * así que se guarda en globalThis para no abrir un pool nuevo en cada cambio.
 * Se crea perezosamente para no exigir DATABASE_URL durante `next build`.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function crearCliente() {
  // Pool propio (en vez de pasarle la URL a PrismaPg) para poder registrarlo en Vercel.
  // En Neon, DATABASE_URL es la conexión "pooled" (PgBouncer): aguanta muchas instancias a la vez.
  const pool = new Pool({
    connectionString: getEnv().DATABASE_URL,
    idleTimeoutMillis: 5_000, // conexiones ociosas se cierran rápido (recomendación de Vercel)
    connectionTimeoutMillis: 10_000, // si la base no responde, falla en vez de quedarse colgado
  });
  // Sin este listener, una conexión ociosa que el servidor corta (Neon suspende el cómputo
  // tras unos minutos sin uso) emite un error sin manejar y tumba el proceso.
  pool.on("error", (error) => console.error("[db] Conexión ociosa cerrada:", error.message));
  // En Vercel (Fluid compute) mantiene viva la instancia hasta cerrar las conexiones ociosas,
  // para no dejar conexiones colgadas al suspenderla. Fuera de Vercel no hace nada.
  attachDatabasePool(pool);
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}

export function db(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = crearCliente();
  }
  return globalForPrisma.prisma;
}
