"use server";

import { refresh, revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { notifyUsers, siteUrl } from "@/lib/email";
import { lockProfile, recomputeRatings } from "@/lib/ratings";
import {
  RATE_LIMIT,
  replySchema,
  reportSchema,
  reviewPhotosSchema,
  reviewSchema,
  type ReviewState,
  type SimpleState,
} from "@/lib/reviews";
import { hasContacted } from "@/lib/events";
import { ownsPath, removeUploads, verifyUploads } from "@/lib/storage";

/**
 * Crea o actualiza la reseña del usuario logueado (una por usuario por perfil)
 * y recalcula promedio, cantidad y puntaje en la misma transacción.
 * Solo puede opinar quien contactó al profesional desde la plataforma.
 */
export async function saveReview(profileId: string, _prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const session = await auth();
  const authorId = session?.user?.id;
  if (!authorId) return { status: "error", message: "Ingresá para dejar tu reseña." };

  const parsed = reviewSchema.safeParse({ stars: formData.get("stars"), text: formData.get("text") });
  if (!parsed.success) {
    const fields: Partial<Record<"stars" | "text", string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as "stars" | "text";
      fields[key] ??= issue.message;
    }
    return { status: "error", message: "Revisá los datos de tu reseña.", fields };
  }
  const { stars, text } = parsed.data;

  let photosRaw: unknown = [];
  try {
    photosRaw = JSON.parse(String(formData.get("photos") ?? "[]"));
  } catch {}
  const photosParsed = reviewPhotosSchema.safeParse(photosRaw);
  if (!photosParsed.success) return { status: "error", message: photosParsed.error.issues[0].message };
  const photos = photosParsed.data;

  const [profile, author, recent, contacted, existing] = await Promise.all([
    db.profile.findUnique({ where: { id: profileId }, select: { userId: true, name: true } }),
    db.user.findUnique({ where: { id: authorId }, select: { id: true, name: true } }),
    db.review.count({
      where: { authorId, updatedAt: { gte: new Date(Date.now() - RATE_LIMIT.windowMinutes * 60_000) } },
    }),
    hasContacted(profileId, authorId),
    db.review.findUnique({ where: { profileId_authorId: { profileId, authorId } }, select: { id: true, photos: true } }),
  ]);
  if (!profile) return { status: "error", message: "Ese perfil ya no existe." };
  if (!author) return { status: "error", message: "Tu sesión es anterior a tu cuenta: salí y volvé a ingresar." };
  if (profile.userId === authorId) return { status: "error", message: "No podés calificar tu propio perfil." };
  if (!contacted && !existing) {
    return { status: "error", message: "Para opinar, primero contactá al profesional por WhatsApp desde esta página." };
  }
  if (recent >= RATE_LIMIT.max) {
    return { status: "error", message: "Hiciste muchas reseñas seguidas. Probá de nuevo en unos minutos." };
  }

  // Fotos: las ya guardadas se conservan; las nuevas tienen que ser del autor y existir en Storage
  const kept = new Set(existing?.photos ?? []);
  const added = photos.filter((p) => !kept.has(p));
  if (added.some((p) => !ownsPath("review", authorId, p))) return { status: "error", message: "Hay una foto inválida." };
  if (added.length && !(await verifyUploads(added))) {
    return { status: "error", message: "Alguna foto no terminó de subirse o no es válida. Probá de nuevo." };
  }
  const removed = [...kept].filter((p) => !photos.includes(p));

  await db.$transaction(async (tx) => {
    await lockProfile(tx, profileId);
    await tx.review.upsert({
      where: { profileId_authorId: { profileId, authorId } },
      create: { profileId, authorId, stars, text, photos, contacted },
      update: { stars, text, photos, contacted: contacted || undefined },
    });
    await recomputeRatings(tx, profileId);
  });
  await removeUploads(removed);

  if (!existing) {
    notifyUsers([profile.userId], (name) => ({
      subject: `Recibiste una reseña de ${stars} ★`,
      text: `Hola ${name},\n\n${author.name ?? "Un cliente"} dejó una reseña en tu perfil:\n\n"${text}"\n\nPodés responderla desde ${siteUrl()}/profesional/${profileId}`,
    }));
  }

  revalidatePath("/"); // el listado muestra promedio y cantidad
  refresh(); // re-renderiza el detalle con la reseña nueva
  return { status: "ok", message: existing ? "Actualizamos tu reseña." : "¡Gracias por tu reseña!" };
}

/** Borra la reseña propia y recalcula el promedio. */
export async function deleteReview(profileId: string): Promise<ReviewState> {
  const session = await auth();
  const authorId = session?.user?.id;
  if (!authorId) return { status: "error", message: "Ingresá para continuar." };

  const review = await db.review.findUnique({
    where: { profileId_authorId: { profileId, authorId } },
    select: { photos: true },
  });
  await db.$transaction(async (tx) => {
    await lockProfile(tx, profileId);
    await tx.review.deleteMany({ where: { profileId, authorId } });
    await recomputeRatings(tx, profileId);
  });
  await removeUploads(review?.photos ?? []);

  revalidatePath("/");
  refresh();
  return { status: "ok", message: "Borramos tu reseña." };
}

/** El dueño del perfil responde (o edita su respuesta a) una reseña. Texto vacío = borrar la respuesta. */
export async function replyToReview(reviewId: string, _prev: SimpleState, formData: FormData): Promise<SimpleState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { status: "error", message: "Ingresá para continuar." };

  const review = await db.review.findUnique({
    where: { id: reviewId },
    select: { authorId: true, profileId: true, profile: { select: { userId: true, name: true } } },
  });
  if (!review || review.profile.userId !== userId) return { status: "error", message: "Solo el profesional puede responder." };

  const raw = String(formData.get("reply") ?? "").trim();
  if (!raw) {
    await db.review.update({ where: { id: reviewId }, data: { reply: null, repliedAt: null } });
    refresh();
    return { status: "ok", message: "Borramos tu respuesta." };
  }
  const parsed = replySchema.safeParse(raw);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  await db.review.update({ where: { id: reviewId }, data: { reply: parsed.data, repliedAt: new Date() } });
  notifyUsers([review.authorId], (name) => ({
    subject: `${review.profile.name} respondió tu reseña`,
    text: `Hola ${name},\n\n${review.profile.name} respondió tu reseña:\n\n"${parsed.data}"\n\n${siteUrl()}/profesional/${review.profileId}`,
  }));
  refresh();
  return { status: "ok", message: "Publicamos tu respuesta." };
}

/** Denuncia una reseña para que la revise un admin (una denuncia por usuario por reseña). */
export async function reportReview(reviewId: string, _prev: SimpleState, formData: FormData): Promise<SimpleState> {
  const session = await auth();
  const reporterId = session?.user?.id;
  if (!reporterId) return { status: "error", message: "Ingresá para denunciar." };

  const parsed = reportSchema.safeParse({ reason: formData.get("reason"), details: formData.get("details") ?? "" });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const review = await db.review.findUnique({ where: { id: reviewId }, select: { authorId: true } });
  if (!review) return { status: "error", message: "Esa reseña ya no existe." };
  if (review.authorId === reporterId) return { status: "error", message: "No podés denunciar tu propia reseña." };

  const recent = await db.report.count({ where: { reporterId, createdAt: { gte: new Date(Date.now() - 3_600_000) } } });
  if (recent >= 10) return { status: "error", message: "Hiciste muchas denuncias. Probá más tarde." };

  await db.report.upsert({
    where: { reporterId_reviewId: { reporterId, reviewId } },
    create: { reporterId, reviewId, ...parsed.data },
    update: { ...parsed.data, status: "OPEN", resolvedAt: null },
  });
  return { status: "ok", message: "Gracias. Vamos a revisar la reseña." };
}

/** Agrega o quita el perfil de los favoritos del usuario. */
export async function toggleFavorite(profileId: string): Promise<{ ok: boolean; favorite?: boolean; message?: string }> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, message: "Ingresá para guardar favoritos." };

  const key = { userId_profileId: { userId, profileId } };
  const existing = await db.favorite.findUnique({ where: key, select: { userId: true } });
  if (existing) {
    await db.favorite.delete({ where: key });
  } else {
    const exists = await db.profile.count({ where: { id: profileId } });
    if (!exists) return { ok: false, message: "Ese perfil ya no existe." };
    await db.favorite.create({ data: { userId, profileId } });
  }
  revalidatePath("/favoritos");
  return { ok: true, favorite: !existing };
}
