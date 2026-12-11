import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // La CLI (migrate / seed) usa la conexión DIRECTA. En Neon, la "pooled" pasa por
    // PgBouncer y no sirve para migraciones; la integración de Vercel la entrega como
    // DATABASE_URL_UNPOOLED. La app en ejecución usa DATABASE_URL (pooled).
    // `prisma generate` no necesita base de datos (funciona en CI o en la build).
    url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "",
  },
});
