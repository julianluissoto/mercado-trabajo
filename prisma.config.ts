import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Mismo archivo de variables que usa Next.js
config({ path: [".env.local", ".env"], quiet: true }); // el que exista (como Next.js)

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // La CLI (migraciones) usa la conexión DIRECTA de Supabase (puerto 5432).
    // La app usa DATABASE_URL (pooler, puerto 6543) en src/lib/db.ts.
    // process.env (y no env()) para que `prisma generate` funcione sin base configurada.
    url: process.env.DIRECT_URL,
  },
});
