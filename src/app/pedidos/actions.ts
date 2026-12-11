"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getTradeOf, tradeExists } from "@/lib/trades";
import { db } from "@/lib/db";
import { notifyUsers, siteUrl } from "@/lib/email";
import { resolveUbicacion } from "@/lib/georef";
import { JOB_LIMIT, jobResponseSchema, jobSchema, prosForJob } from "@/lib/jobs";
import { fieldErrors, type FormState } from "@/lib/profile-schema";
import type { SimpleState } from "@/lib/reviews";
import { ownsPath, removeUploads, verifyUploads } from "@/lib/storage";

/** Publica un pedido de presupuesto y avisa a los profesionales de la zona. */
export async function createJob(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { status: "error", message: "Tu sesión expiró. Volvé a ingresar." };

  let photos: unknown = [];
  try {
    photos = JSON.parse(String(formData.get("photos") ?? "[]"));
  } catch {}
  const parsed = jobSchema.safeParse({
    trade: formData.get("trade"),
    description: formData.get("description"),
    provinciaId: formData.get("provinciaId"),
    localidadId: formData.get("localidadId"),
    photos,
  });
  if (!parsed.success) return { status: "error", message: "Revisá los datos del pedido.", fields: fieldErrors(parsed.error) };
  const data = parsed.data;
  // Oficios propios: solo los que ya usa algún profesional (si no, el pedido no le llega a nadie)
  if (!(await tradeExists(data.trade))) {
    return { status: "error", message: "Revisá los datos del pedido.", fields: { trade: "Elegí un oficio de la lista" } };
  }

  const recent = await db.jobRequest.count({
    where: { authorId: userId, createdAt: { gte: new Date(Date.now() - JOB_LIMIT.perHours * 3_600_000) } },
  });
  if (recent >= JOB_LIMIT.max) return { status: "error", message: "Publicaste muchos pedidos hoy. Probá mañana." };

  const ubic = await resolveUbicacion(data.provinciaId, data.localidadId);
  if (!ubic) return { status: "error", message: "Elegí una localidad de la lista.", fields: { localidadId: "Elegí una localidad de la lista" } };

  if (data.photos.some((p) => !ownsPath("job", userId, p))) return { status: "error", message: "Hay una foto inválida." };
  if (data.photos.length && !(await verifyUploads(data.photos))) {
    return { status: "error", message: "Alguna foto no terminó de subirse. Probá de nuevo." };
  }

  const job = await db.jobRequest.create({
    data: { authorId: userId, trade: data.trade, description: data.description, photos: data.photos, ...ubic },
  });

  const pros = await prosForJob(data.trade, ubic, userId);
  const tradeLabel = (await getTradeOf())(data.trade).label.toLowerCase();
  notifyUsers(
    pros.map((p) => p.userId),
    (name) => ({
      subject: `Nuevo pedido de ${tradeLabel} en ${ubic.localidadNombre}`,
      text: `Hola ${name},\n\nAlguien necesita un ${tradeLabel} en ${ubic.localidadNombre}:\n\n"${data.description.slice(0, 300)}"\n\nRespondé desde ${siteUrl()}/mi-panel#pedidos`,
    }),
  );

  redirect(`/pedidos?nuevo=${job.id}`);
}

/** Cierra (o reabre) un pedido propio. */
export async function setJobStatus(requestId: string, status: "OPEN" | "CLOSED") {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return;
  await db.jobRequest.updateMany({ where: { id: requestId, authorId: userId }, data: { status } });
  refresh();
}

/** Borra un pedido propio con sus fotos. */
export async function deleteJob(requestId: string) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return;
  const job = await db.jobRequest.findFirst({ where: { id: requestId, authorId: userId }, select: { photos: true } });
  if (!job) return;
  await db.jobRequest.delete({ where: { id: requestId } });
  await removeUploads(job.photos);
  refresh();
}

/** Un profesional responde a un pedido (una respuesta por profesional; se puede editar). */
export async function respondToJob(requestId: string, _prev: SimpleState, formData: FormData): Promise<SimpleState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { status: "error", message: "Tu sesión expiró." };

  const parsed = jobResponseSchema.safeParse(formData.get("message"));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const [profile, job] = await Promise.all([
    db.profile.findUnique({ where: { userId }, select: { id: true, name: true, trades: true } }),
    db.jobRequest.findUnique({ where: { id: requestId }, select: { authorId: true, trade: true, status: true } }),
  ]);
  if (!profile) return { status: "error", message: "Necesitás un perfil publicado para responder." };
  if (!job || job.status !== "OPEN") return { status: "error", message: "Ese pedido ya está cerrado." };
  if (job.authorId === userId) return { status: "error", message: "No podés responder tu propio pedido." };
  if (!profile.trades.includes(job.trade)) return { status: "error", message: "El pedido no es de tu oficio." };

  const existing = await db.jobResponse.findUnique({
    where: { requestId_profileId: { requestId, profileId: profile.id } },
    select: { id: true },
  });
  await db.jobResponse.upsert({
    where: { requestId_profileId: { requestId, profileId: profile.id } },
    create: { requestId, profileId: profile.id, message: parsed.data },
    update: { message: parsed.data },
  });
  if (!existing) {
    notifyUsers([job.authorId], (name) => ({
      subject: `${profile.name} respondió tu pedido`,
      text: `Hola ${name},\n\n${profile.name} respondió tu pedido de presupuesto:\n\n"${parsed.data}"\n\nMirá todas las respuestas en ${siteUrl()}/pedidos`,
    }));
  }
  refresh();
  return { status: "ok", message: existing ? "Actualizamos tu respuesta." : "Enviamos tu respuesta." };
}
