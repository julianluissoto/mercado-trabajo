import { auth } from "@/auth";
import { db } from "@/lib/db";
import { isBot, logEvent } from "@/lib/events";
import { waHref } from "@/lib/phone";
import { isProfileId } from "@/lib/profiles";

/**
 * "Contactar por WhatsApp": registra el contacto (habilita la reseña y alimenta las
 * estadísticas del profesional) y redirige a wa.me. El número nunca viaja en el HTML.
 */
export async function GET(req: Request, { params }: RouteContext<"/api/contacto/[id]">) {
  const { id } = await params;
  if (!isProfileId(id)) return new Response("Perfil inválido", { status: 404 });

  const session = await auth();
  const userId = session?.user?.id ?? null;
  const profile = isBot(req.headers.get("user-agent"))
    ? await db.profile.findUnique({ where: { id }, select: { phone: true, name: true } })
    : await logEvent(id, "CONTACT", userId, 60);
  if (!profile) return new Response("Perfil no encontrado", { status: 404 });

  const origen = new URL(req.url).searchParams.get("origen");
  const text =
    origen === "pedido"
      ? `Hola ${profile.name.split(" ")[0]}, vi tu respuesta a mi pedido en Mercado Trabajo.`
      : `Hola ${profile.name.split(" ")[0]}, te encontré en Mercado Trabajo.`;
  return new Response(null, {
    status: 303,
    headers: { Location: waHref(profile.phone, text), "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}
