import { auth } from "@/auth";
import { db } from "@/lib/db";

/** Exporta los datos del usuario (derecho de acceso, Ley 25.326). */
export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return new Response("No autorizado", { status: 401 });
  const data = await db.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      image: true,
      notifyEmail: true,
      createdAt: true,
      profile: { include: { media: true, references: true } },
      reviews: { select: { profileId: true, stars: true, text: true, photos: true, createdAt: true, updatedAt: true } },
      favorites: { select: { profileId: true, createdAt: true } },
      jobRequests: { include: { responses: { select: { profileId: true, message: true, createdAt: true } } } },
      reports: { select: { reviewId: true, reason: true, details: true, status: true, createdAt: true } },
    },
  });
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="mercado-trabajo-mis-datos.json"',
      "Cache-Control": "no-store",
    },
  });
}
