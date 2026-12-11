import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";

/**
 * Sesión del usuario en Server Components.
 * Con cacheComponents, auth() usa crypto antes de leer cookies y Next lo marca
 * como valor inestable durante el prerender: connection() lo deja explícitamente
 * para request time. Llamar siempre dentro de un <Suspense>.
 */
export async function getSession() {
  await connection();
  return auth();
}

/** Para páginas privadas: devuelve el id del usuario o redirige a /ingresar (volviendo a `path`). */
export async function requireUserId(path: string): Promise<string> {
  const session = await getSession();
  const id = session?.user?.id;
  if (!id) redirect(`/ingresar?callbackUrl=${encodeURIComponent(path)}`);
  return id;
}
