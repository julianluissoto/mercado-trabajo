import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { JobRespondForm } from "@/components/JobTools";
import { getTradeOf } from "@/lib/trades";
import { db } from "@/lib/db";
import { formatKm } from "@/lib/geo";
import { jobsForPro, JOB_DAYS } from "@/lib/jobs";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Mi panel", robots: { index: false } };

export default function MiPanelPage() {
  return (
    <main className="wrap py-6">
      <div className="mx-auto max-w-200">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white shadow-card" />}>
          <Panel />
        </Suspense>
      </div>
    </main>
  );
}

const DAY = 86_400_000;
const dateFmt = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short" });

const STATUS: Record<string, { text: string; cls: string }> = {
  NONE: { text: "Sin verificar. Subí una foto de tu certificado o matrícula y pedí la verificación.", cls: "text-muted" },
  PENDING: { text: "En revisión: un administrador está revisando tus certificados.", cls: "text-accent" },
  APPROVED: { text: "✓ Verificado. Tu perfil muestra la insignia verde.", cls: "text-success" },
  REJECTED: { text: "No aprobada.", cls: "text-danger" },
};

async function Panel() {
  const tradeOf = await getTradeOf();
  const userId = await requireUserId("/mi-panel");
  const profile = await db.profile.findUnique({ where: { userId } });
  if (!profile) redirect("/publicar");

  const { views7, views30, contacts7, contacts30, favorites, unanswered, jobs, now } = await loadStats(profile);
  const status = STATUS[profile.verificationStatus];
  const featured = profile.featuredUntil && profile.featuredUntil.getTime() > now;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[1.3rem] font-bold">📊 Mi panel</h1>
        <div className="flex gap-2">
          <Link href={`/profesional/${profile.id}`} className="btn btn-soft">
            Ver mi perfil
          </Link>
          <Link href="/publicar" className="btn btn-primary">
            ✏️ Editar
          </Link>
        </div>
      </div>

      <section className="rounded-lg bg-white p-4 shadow-card">
        <h2 className="mb-2 font-bold">Actividad</h2>
        <table className="w-full text-[.95rem]">
          <thead className="text-left text-[.82rem] text-muted">
            <tr>
              <th className="py-1 font-normal" />
              <th className="py-1 text-right font-normal">Últimos 7 días</th>
              <th className="py-1 text-right font-normal">Últimos 30 días</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            <tr className="border-t border-line">
              <td className="py-1.5">👀 Visitas al perfil</td>
              <td className="text-right">{views7}</td>
              <td className="text-right">{views30}</td>
            </tr>
            <tr className="border-t border-line">
              <td className="py-1.5">💬 Contactos por WhatsApp</td>
              <td className="text-right">{contacts7}</td>
              <td className="text-right">{contacts30}</td>
            </tr>
          </tbody>
        </table>
        <ul className="mt-3 grid gap-1 border-t border-line pt-3 text-[.92rem]">
          <li>
            ⭐ {profile.ratingCount ? `${profile.ratingAvg.toFixed(1)} de promedio en ${profile.ratingCount} reseña${profile.ratingCount > 1 ? "s" : ""}` : "Todavía no tenés reseñas"}
            {unanswered > 0 && (
              <>
                {" · "}
                <Link href={`/profesional/${profile.id}#resenas`}>
                  {unanswered} sin responder
                </Link>
              </>
            )}
          </li>
          <li>❤️ {favorites} persona{favorites !== 1 && "s"} te guardaron en favoritos</li>
          <li className={status.cls}>
            🛡️ {status.text}
            {profile.verificationStatus === "REJECTED" && profile.verificationNote && ` Motivo: ${profile.verificationNote}`}
          </li>
          {featured && <li className="text-accent">★ Perfil destacado hasta el {dateFmt.format(profile.featuredUntil!)}</li>}
        </ul>
      </section>

      <section id="pedidos" className="mt-4 scroll-mt-28 rounded-lg bg-white p-4 shadow-card">
        <h2 className="font-bold">📝 Pedidos de presupuesto en tu zona</h2>
        <p className="mb-2 text-[.85rem] text-muted">
          De tus oficios, dentro de tus {profile.coverageKm} km, de los últimos {JOB_DAYS} días.
        </p>
        {jobs.length === 0 && <p className="text-muted">No hay pedidos abiertos por ahora. Te avisamos por email cuando llegue uno.</p>}
        {jobs.map((j) => {
          const t = tradeOf(j.trade);
          const mine = j.responses[0];
          return (
            <article key={j.id} className="mt-2 rounded-card border border-line p-3">
              <div className="flex flex-wrap justify-between gap-2 text-[.9rem]">
                <b>
                  {t.icon} {t.label} · {j.localidadNombre} ({formatKm(j.distanceKm)})
                </b>
                <span className="text-muted">
                  {dateFmt.format(j.createdAt)} · {j._count.responses} respuesta{j._count.responses !== 1 && "s"}
                </span>
              </div>
              <p className="mt-1 text-[.92rem] whitespace-pre-line">{j.description}</p>
              {mine && <p className="mt-1 text-[.85rem] text-success">✓ Ya respondiste. Podés editar tu respuesta.</p>}
              <JobRespondForm requestId={j.id} current={mine?.message} />
            </article>
          );
        })}
      </section>
    </>
  );
}

async function loadStats(profile: Parameters<typeof jobsForPro>[0]) {
  const now = Date.now();
  const count = (type: "VIEW" | "CONTACT", days: number) =>
    db.profileEvent.count({ where: { profileId: profile.id, type, createdAt: { gte: new Date(now - days * DAY) } } });
  const [views7, views30, contacts7, contacts30, favorites, unanswered, jobs] = await Promise.all([
    count("VIEW", 7),
    count("VIEW", 30),
    count("CONTACT", 7),
    count("CONTACT", 30),
    db.favorite.count({ where: { profileId: profile.id } }),
    db.review.count({ where: { profileId: profile.id, reply: null } }),
    jobsForPro(profile),
  ]);
  return { views7, views30, contacts7, contacts30, favorites, unanswered, jobs, now };
}
