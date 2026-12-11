import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * Cliente Prisma único por proceso. Usa DATABASE_URL: el pooler de Supabase (puerto 6543),
 * pensado para serverless (Vercel). En dev se reutiliza entre recargas de HMR.
 *
 * Se crea recién en el primer uso: importar `db` (p. ej. desde src/auth.ts) no rompe
 * las páginas que no consultan la base si DATABASE_URL todavía no está configurada.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function getClient(): PrismaClient {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Falta DATABASE_URL en .env (o .env.local) (ver .env.example)");
  const client = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  globalForPrisma.prisma = client; // también en producción: una instancia por proceso
  return client;
}

export const db = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
