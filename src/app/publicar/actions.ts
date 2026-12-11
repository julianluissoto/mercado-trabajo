"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth, signOut } from "@/auth";
import { db } from "@/lib/db";
import { resolveUbicacion } from "@/lib/georef";
import { recomputeRatings } from "@/lib/ratings";
import { fieldErrors, profileSchema, type FormState } from "@/lib/profile-schema";
import { ownsPath, publicUrl, removeUploads, verifyUploads } from "@/lib/storage";

/** Crea o actualiza el perfil del usuario logueado (1 por usuario). El payload viaja como JSON. */
export async function saveProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { status: "error", message: "Tu sesión expiró. Ingresá de nuevo." };

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { status: "error", message: "No pudimos leer el formulario." };
  }
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", message: "Revisá los campos marcados.", fields: fieldErrors(parsed.error) };
  }
  const data = parsed.data;

  const ubicacion = await resolveUbicacion(data.provinciaId, data.localidadId).catch(() => null);
  if (!ubicacion) {
    return { status: "error", message: "Revisá tu ubicación.", fields: { localidadId: "Elegí tu localidad de la lista" } };
  }

  const [user, existing] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { id: true } }),
    db.profile.findUnique({
      where: { userId },
      select: { id: true, verificationStatus: true, media: { select: { id: true, storagePath: true } } },
    }),
  ]);
  if (!user) return { status: "error", message: "Tu sesión es anterior a tu cuenta: salí y volvé a ingresar." };

  // Fotos: las existentes tienen que ser de este perfil; las nuevas, subidas por este usuario
  const existingIds = new Set(existing?.media.map((m) => m.id));
  const kept = data.media.filter((m) => m.id);
  const added = data.media.filter((m) => m.path);
  if (kept.some((m) => !existingIds.has(m.id!))) return { status: "error", message: "Una de las fotos no es tuya." };
  if (added.some((m) => !ownsPath("profile", userId, m.path!))) return { status: "error", message: "Foto inválida." };
  if (!(await verifyUploads(added.map((m) => m.path!)))) {
    return { status: "error", message: "Alguna imagen no terminó de subirse o no es válida. Quitala y subila de nuevo." };
  }
  const removed = existing?.media.filter((m) => !kept.some((k) => k.id === m.id)) ?? [];

  // Verificación: requiere al menos un certificado
  const hasCert = data.media.some((m) => m.type === "CERTIFICADO");
  const prevStatus = existing?.verificationStatus ?? "NONE";
  const verificationStatus = !hasCert
    ? "NONE"
    : data.requestVerification && (prevStatus === "NONE" || prevStatus === "REJECTED")
      ? "PENDING"
      : prevStatus;

  const fields = {
    name: data.name,
    phone: data.phone,
    trades: data.trades,
    description: data.description,
    ...ubicacion,
    coverageKm: data.coverageKm,
    experienceYears: data.experienceYears,
    urgent24h: data.urgent24h,
    schedule: data.schedule,
    visitFee: data.visitFee,
    paymentMethods: data.paymentMethods,
    refsConsent: data.references.length > 0 && data.refsConsent,
    verificationStatus,
    ...(verificationStatus === "PENDING" ? { verificationNote: "" } : {}),
  };

  const profile = await db.$transaction(async (tx) => {
    const p = existing
      ? await tx.profile.update({ where: { id: existing.id }, data: fields })
      : await tx.profile.create({ data: { ...fields, userId } });

    if (removed.length) await tx.profileMedia.deleteMany({ where: { id: { in: removed.map((m) => m.id) } } });
    for (const m of kept) {
      await tx.profileMedia.update({ where: { id: m.id }, data: { type: m.type, caption: m.caption } });
    }
    if (added.length) {
      await tx.profileMedia.createMany({
        data: added.map((m) => ({ profileId: p.id, type: m.type, caption: m.caption, storagePath: m.path!, url: publicUrl(m.path!) })),
      });
    }
    await tx.reference.deleteMany({ where: { profileId: p.id } });
    if (data.references.length) {
      await tx.reference.createMany({ data: data.references.map((r) => ({ ...r, profileId: p.id })) });
    }
    return p;
  });

  await removeUploads(removed.map((m) => m.storagePath));
  revalidatePath("/");
  redirect(`/profesional/${profile.id}?${existing ? "actualizado" : "publicado"}=1`);
}

/** Da de baja el perfil (y sus fotos). La cuenta de usuario sigue existiendo. */
export async function deleteProfile(): Promise<FormState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { status: "error", message: "Tu sesión expiró." };
  const profile = await db.profile.findUnique({
    where: { userId },
    select: { id: true, media: { select: { storagePath: true } }, reviews: { select: { photos: true } } },
  });
  if (!profile) redirect("/");
  await db.profile.delete({ where: { id: profile.id } });
  await removeUploads([...profile.media.map((m) => m.storagePath), ...profile.reviews.flatMap((r) => r.photos)]);
  revalidatePath("/");
  redirect("/?perfil-eliminado=1");
}

/** Borra la cuenta completa: perfil, reseñas, favoritos, pedidos y fotos. Ley 25.326 (derecho de supresión). */
export async function deleteAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { status: "error", message: "Tu sesión expiró." };
  if (String(formData.get("confirm") ?? "").trim().toUpperCase() !== "ELIMINAR") {
    return { status: "error", message: "Escribí ELIMINAR para confirmar.", fields: { confirm: "Escribí ELIMINAR" } };
  }
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      profile: { select: { media: { select: { storagePath: true } }, reviews: { select: { photos: true } } } },
      reviews: { select: { photos: true } },
      jobRequests: { select: { photos: true } },
    },
  });
  if (user) {
    const files = [
      ...(user.profile?.media.map((m) => m.storagePath) ?? []),
      ...(user.profile?.reviews.flatMap((r) => r.photos) ?? []),
      ...user.reviews.flatMap((r) => r.photos),
      ...user.jobRequests.flatMap((j) => j.photos),
    ];
    // Reseñas de este usuario: hay que recalcular el promedio de cada perfil afectado
    const affected = await db.review.findMany({ where: { authorId: userId }, select: { profileId: true } });
    await db.user.delete({ where: { id: userId } });
    for (const { profileId } of affected) await recomputeRatings(db, profileId);
    await removeUploads(files);
  }
  revalidatePath("/");
  await signOut({ redirectTo: "/?cuenta-eliminada=1" });
  return { status: "idle" };
}
