import { db } from "@/lib/db";

const BOT = /bot|crawler|spider|crawling|preview|facebookexternalhit|whatsapp|slurp/i;
export const isBot = (ua: string | null) => !ua || BOT.test(ua);

/**
 * Registra una visita o un contacto. Para usuarios logueados no se repite
 * el mismo evento dentro de la ventana (evita inflar las estadísticas con recargas).
 * El dueño del perfil no cuenta.
 */
export async function logEvent(profileId: string, type: "VIEW" | "CONTACT", userId: string | null, windowMinutes: number) {
  const profile = await db.profile.findUnique({ where: { id: profileId }, select: { userId: true, phone: true, name: true } });
  if (!profile) return null;
  if (userId === profile.userId) return profile;
  if (userId) {
    const recent = await db.profileEvent.findFirst({
      where: { profileId, userId, type, createdAt: { gte: new Date(Date.now() - windowMinutes * 60_000) } },
      select: { id: true },
    });
    if (recent) return profile;
  }
  await db.profileEvent.create({ data: { profileId, type, userId } });
  return profile;
}

/** El usuario tocó "Contactar por WhatsApp" desde la plataforma (habilita la reseña). */
export async function hasContacted(profileId: string, userId: string) {
  const ev = await db.profileEvent.findFirst({ where: { profileId, userId, type: "CONTACT" }, select: { id: true } });
  return !!ev;
}
