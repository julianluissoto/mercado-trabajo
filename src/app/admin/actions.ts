"use server";

import { refresh, revalidatePath, updateTag } from "next/cache";
import { auth } from "@/auth";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { notifyUsers, siteUrl } from "@/lib/email";
import { lockProfile, recomputeRatings } from "@/lib/ratings";
import { removeUploads } from "@/lib/storage";
import { CUSTOM_TRADE_ICON, isTradeSlug, RESERVED_SLUGS, TRADES } from "@/lib/catalog";
import { slugify } from "@/lib/slug";
import { getCustomTrades, OFFICIAL_TRADES_TAG, TRADES_TAG } from "@/lib/trades";

async function requireAdmin() {
  const session = await auth();
  if (!isAdmin(session)) throw new Error("No autorizado");
}

/** Borra una reseña y recalcula el promedio del perfil (las denuncias se borran en cascada). */
async function removeReview(reviewId: string) {
  const review = await db.review.findUnique({ where: { id: reviewId }, select: { profileId: true, photos: true } });
  if (!review) return;
  await db.$transaction(async (tx) => {
    await lockProfile(tx, review.profileId);
    await tx.review.delete({ where: { id: reviewId } });
    await recomputeRatings(tx, review.profileId);
  });
  await removeUploads(review.photos);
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
    await removeReview(report.reviewId);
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

/** Un admin borra cualquier reseña (desde el perfil). */
export async function adminDeleteReview(reviewId: string) {
  await requireAdmin();
  await removeReview(reviewId);
  revalidatePath("/");
  refresh();
}

/** Un admin borra cualquier pedido de presupuesto (con sus respuestas y fotos). */
export async function adminDeleteJob(requestId: string) {
  await requireAdmin();
  const job = await db.jobRequest.findUnique({ where: { id: requestId }, select: { photos: true } });
  if (!job) return;
  await db.jobRequest.delete({ where: { id: requestId } });
  await removeUploads(job.photos);
  refresh();
}

// ---------- Rubros oficiales ----------

export type TradeFormState = { status: "idle" } | { status: "ok"; message: string } | { status: "error"; message: string };

const clean = (v: FormDataEntryValue | null) => String(v ?? "").normalize("NFC").trim().replace(/\s+/g, " ");
const isEmoji = (v: string) => v.length >= 1 && v.length <= 16 && /\p{Extended_Pictographic}/u.test(v);

function parseTradeForm(formData: FormData) {
  const label = clean(formData.get("label"));
  const plural = clean(formData.get("plural")) || label;
  const icon = clean(formData.get("icon")) || CUSTOM_TRADE_ICON;
  if (label.length < 2 || label.length > 40) return { error: "El nombre tiene que tener entre 2 y 40 caracteres." } as const;
  if (plural.length > 60) return { error: "El plural puede tener hasta 60 caracteres." } as const;
  if (!isEmoji(icon)) return { error: "El ícono tiene que ser un emoji (por ejemplo 📚)." } as const;
  return { label: label.charAt(0).toLocaleUpperCase("es") + label.slice(1), plural, icon } as const;
}

async function afterTradeChange() {
  updateTag(OFFICIAL_TRADES_TAG);
  updateTag(TRADES_TAG);
  revalidatePath("/", "layout");
}

/**
 * Crea un rubro oficial. Con "fromCustom", lo "asciende" desde un oficio propio de los
 * profesionales: los perfiles y pedidos que usaban ese nombre pasan al rubro nuevo.
 */
export async function createTrade(_prev: TradeFormState, formData: FormData): Promise<TradeFormState> {
  await requireAdmin();
  const parsed = parseTradeForm(formData);
  if ("error" in parsed) return { status: "error", message: parsed.error! };
  const id = slugify(parsed.label);
  if (!isTradeSlug(id) || RESERVED_SLUGS.has(id)) return { status: "error", message: `"${parsed.label}" no sirve como nombre de rubro: probá con otro.` };

  const official = await db.trade.findMany({ select: { id: true, label: true, plural: true, icon: true } });
  const clash = [...TRADES, ...official].find(
    (t) => t.id === id || slugify(t.label) === id || slugify(t.plural) === id || slugify(t.label) === slugify(parsed.plural),
  );
  if (clash) return { status: "error", message: `Ya existe el rubro "${clash.label}".` };

  const fromCustom = clean(formData.get("fromCustom"));
  await db.$transaction(async (tx) => {
    await tx.trade.create({ data: { id, ...parsed } });
    // Los oficios propios con el mismo nombre (sin importar mayúsculas ni tildes) pasan al rubro oficial
    const customs = (await getCustomTrades()).map((t) => t.label).filter((l) => l === fromCustom || slugify(l) === id);
    for (const from of customs) {
      const profiles = await tx.profile.findMany({ where: { trades: { has: from } }, select: { id: true, trades: true } });
      for (const p of profiles) {
        const trades = [...new Set(p.trades.map((t) => (t === from ? id : t)))];
        await tx.profile.update({ where: { id: p.id }, data: { trades } });
      }
      await tx.jobRequest.updateMany({ where: { trade: from }, data: { trade: id } });
    }
  });
  await afterTradeChange();
  return { status: "ok", message: `Creamos el rubro ${parsed.icon} ${parsed.label}. Ya aparece en las categorías y en /${id}.` };
}

/** Cambia el nombre, el plural o el ícono de un rubro oficial (el id y la URL no cambian). */
export async function updateTrade(id: string, _prev: TradeFormState, formData: FormData): Promise<TradeFormState> {
  await requireAdmin();
  const parsed = parseTradeForm(formData);
  if ("error" in parsed) return { status: "error", message: parsed.error! };
  await db.trade.update({ where: { id }, data: parsed });
  await afterTradeChange();
  return { status: "ok", message: "Guardado." };
}

/** Borra un rubro oficial, solo si ningún perfil ni pedido abierto lo usa. */
export async function deleteTrade(id: string): Promise<TradeFormState> {
  await requireAdmin();
  const [profiles, jobs] = await Promise.all([
    db.profile.count({ where: { trades: { has: id } } }),
    db.jobRequest.count({ where: { trade: id, status: "OPEN" } }),
  ]);
  if (profiles || jobs) {
    return {
      status: "error",
      message: `No se puede borrar: lo usan ${profiles} perfil(es) y ${jobs} pedido(s) abierto(s). Cambiales el rubro primero.`,
    };
  }
  await db.trade.delete({ where: { id } });
  await afterTradeChange();
  return { status: "ok", message: "Rubro borrado." };
}
