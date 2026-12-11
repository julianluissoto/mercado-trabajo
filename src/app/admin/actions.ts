"use server";

import { refresh, revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { notifyUsers, siteUrl } from "@/lib/email";
import { lockProfile, recomputeRatings } from "@/lib/ratings";
import { removeUploads } from "@/lib/storage";

async function requireAdmin() {
  const session = await auth();
  if (!isAdmin(session)) throw new Error("No autorizado");
}

export async function reviewVerification(profileId: string, formData: FormData) {
  await requireAdmin();
  const approve = formData.get("decision") === "approve";
  const note = String(formData.get("note") ?? "").trim().slice(0, 300);
  if (!approve && !note) return; // el rechazo necesita un motivo (el form lo exige)
  const p = await db.profile.update({
    where: { id: profileId },
    data: { verificationStatus: approve ? "APPROVED" : "REJECTED", verificationNote: approve ? "" : note },
    select: { userId: true },
  });
  notifyUsers([p.userId], (name) =>
    approve
      ? { subject: "¡Tu perfil está verificado!", text: `Hola ${name},\n\nRevisamos tus certificados y tu perfil ya muestra la insignia "Certificado verificado".\n\n${siteUrl()}/profesional/${profileId}` }
      : { subject: "No pudimos verificar tu perfil", text: `Hola ${name},\n\nRevisamos tus certificados pero no pudimos aprobar la verificación.\nMotivo: ${note}\n\nPodés subir otra foto y volver a pedirla desde ${siteUrl()}/publicar` },
  );
  revalidatePath("/");
  refresh();
}

export async function resolveReport(reportId: string, action: "dismiss" | "delete-review") {
  await requireAdmin();
  const report = await db.report.findUnique({ where: { id: reportId }, select: { reviewId: true } });
  if (!report) return;
  if (action === "delete-review" && report.reviewId) {
    const review = await db.review.findUnique({ where: { id: report.reviewId }, select: { profileId: true, photos: true } });
    if (review) {
      await db.$transaction(async (tx) => {
        await lockProfile(tx, review.profileId);
        // Las otras denuncias de la misma reseña se borran en cascada con ella
        await tx.review.delete({ where: { id: report.reviewId! } });
        await recomputeRatings(tx, review.profileId);
      });
      await removeUploads(review.photos);
    }
  } else {
    await db.report.update({ where: { id: reportId }, data: { status: "DISMISSED", resolvedAt: new Date() } });
  }
  revalidatePath("/");
  refresh();
}

export async function setFeatured(profileId: string, days: number) {
  await requireAdmin();
  await db.profile.update({
    where: { id: profileId },
    data: { featuredUntil: days > 0 ? new Date(Date.now() + days * 86_400_000) : null },
  });
  revalidatePath("/");
  refresh();
}
