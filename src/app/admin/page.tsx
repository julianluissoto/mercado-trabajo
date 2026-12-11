import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Stars from "@/components/Stars";
import { tradeOf, reportReasonLabel } from "@/lib/catalog";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { resolveReport, reviewVerification, setFeatured } from "./actions";

export const metadata: Metadata = { title: "Administración", robots: { index: false } };

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <main className="wrap py-6">
      <h1 className="mb-4 text-[1.3rem] font-bold">🛡️ Administración</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white shadow-card" />}>
        {searchParams.then((sp) => (
          <Admin q={typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : ""} />
        ))}
      </Suspense>
    </main>
  );
}

const dateFmt = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "numeric" });
const section = "mb-4 rounded-lg bg-white p-4 shadow-card";

async function Admin({ q }: { q: string }) {
  const session = await getSession();
  if (!isAdmin(session)) notFound();

  const now = new Date();
  const [pending, reports, featured, found] = await Promise.all([
    db.profile.findMany({
      where: { verificationStatus: "PENDING" },
      orderBy: { updatedAt: "asc" },
      include: { media: { where: { type: "CERTIFICADO" } } },
    }),
    db.report.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "asc" },
      include: {
        reporter: { select: { name: true } },
        review: { include: { author: { select: { name: true } }, profile: { select: { id: true, name: true } } } },
      },
    }),
    db.profile.findMany({ where: { featuredUntil: { gt: now } }, select: { id: true, name: true, featuredUntil: true } }),
    q
      ? db.profile.findMany({
          where: { name: { contains: q, mode: "insensitive" } },
          take: 20,
          select: { id: true, name: true, trades: true, localidadNombre: true, featuredUntil: true },
        })
      : Promise.resolve([]),
  ]);

  return (
    <>
      <section className={section}>
        <h2 className="mb-2 font-bold">Verificaciones pendientes ({pending.length})</h2>
        {!pending.length && <p className="text-muted">No hay pedidos de verificación.</p>}
        {pending.map((p) => (
          <article key={p.id} className="mt-2 rounded-card border border-line p-3">
            <div className="flex flex-wrap justify-between gap-2">
              <Link href={`/profesional/${p.id}`} className="font-semibold" target="_blank">
                {p.name}
              </Link>
              <span className="text-[.85rem] text-muted">
                {p.trades.map((t) => tradeOf(t).label).join(", ")} · {p.localidadNombre} · desde {dateFmt.format(p.updatedAt)}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {p.media.map((m) => (
                <a key={m.id} href={m.url} target="_blank" rel="noopener" className="w-36 text-[.78rem] text-muted no-underline">
                  <span className="relative block h-24 overflow-hidden rounded-md border border-line">
                    <Image src={m.url} alt={m.caption} fill unoptimized={m.url.startsWith("data:")} sizes="144px" className="object-cover" />
                  </span>
                  {m.caption}
                </a>
              ))}
            </div>
            <p className="mt-1 text-[.8rem] text-muted">
              Para electricistas y gasistas, verificá el número de matrícula en el ente provincial (por ejemplo, ERSeP o el Colegio de Ingenieros
              en Córdoba, o el ENARGAS para gasistas).
            </p>
            <div className="mt-2 flex flex-wrap items-start gap-2">
              <form action={reviewVerification.bind(null, p.id)}>
                <input type="hidden" name="decision" value="approve" />
                <button className="btn btn-primary btn-sm">✓ Aprobar</button>
              </form>
              <form action={reviewVerification.bind(null, p.id)} className="flex flex-wrap gap-2">
                <input type="hidden" name="decision" value="reject" />
                <input name="note" required maxLength={300} placeholder="Motivo del rechazo" className="field w-64 py-1 text-[.85rem]" />
                <button className="btn btn-ghost btn-sm text-danger">Rechazar</button>
              </form>
            </div>
          </article>
        ))}
      </section>

      <section className={section}>
        <h2 className="mb-2 font-bold">Denuncias abiertas ({reports.length})</h2>
        {!reports.length && <p className="text-muted">No hay denuncias.</p>}
        {reports.map((r) => (
          <article key={r.id} className="mt-2 rounded-card border border-line p-3 text-[.9rem]">
            <div className="text-muted">
              {r.reporter.name ?? "Usuario"} denunció el {dateFmt.format(r.createdAt)}: <b className="text-ink">{reportReasonLabel(r.reason)}</b>
              {r.details && ` · “${r.details}”`}
            </div>
            {r.review ? (
              <blockquote className="mt-1.5 border-l-3 border-line pl-3">
                <Stars value={r.review.stars} /> <b>{r.review.author.name}</b> sobre{" "}
                <Link href={`/profesional/${r.review.profile.id}#resenas`} target="_blank">
                  {r.review.profile.name}
                </Link>
                <p>{r.review.text}</p>
              </blockquote>
            ) : (
              <p className="mt-1 text-muted">La reseña ya no existe.</p>
            )}
            <div className="mt-2 flex gap-2">
              <form action={resolveReport.bind(null, r.id, "dismiss")}>
                <button className="btn btn-ghost btn-sm">Descartar denuncia</button>
              </form>
              {r.review && (
                <form action={resolveReport.bind(null, r.id, "delete-review")}>
                  <button className="btn btn-ghost btn-sm text-danger">Borrar reseña</button>
                </form>
              )}
            </div>
          </article>
        ))}
      </section>

      <section className={section}>
        <h2 className="mb-2 font-bold">Perfiles destacados</h2>
        {featured.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-2 border-b border-line py-1.5 text-[.9rem] last:border-b-0">
            <span>
              ★ {p.name} <span className="text-muted">hasta el {dateFmt.format(p.featuredUntil!)}</span>
            </span>
            <form action={setFeatured.bind(null, p.id, 0)}>
              <button className="btn btn-ghost btn-sm">Quitar</button>
            </form>
          </div>
        ))}
        <form className="mt-3 flex gap-2" action="/admin">
          <input name="q" defaultValue={q} placeholder="Buscar profesional por nombre" className="field max-w-80" />
          <button className="btn btn-soft">Buscar</button>
        </form>
        {found.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-2 border-b border-line py-1.5 text-[.9rem] last:border-b-0">
            <span>
              {p.name} <span className="text-muted">· {p.trades.map((t) => tradeOf(t).label).join(", ")} · {p.localidadNombre}</span>
            </span>
            <form action={setFeatured.bind(null, p.id, 30)}>
              <button className="btn btn-soft btn-sm">{p.featuredUntil && p.featuredUntil > now ? "Renovar 30 días" : "Destacar 30 días"}</button>
            </form>
          </div>
        ))}
      </section>
    </>
  );
}
