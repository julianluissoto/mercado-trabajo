import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/AdminTools";
import Stars from "@/components/Stars";
import { CUSTOM_TRADE_ICON, isCustomTrade, reportReasonLabel, TRADES } from "@/lib/catalog";
import { CreateTradeForm, OfficialTradeRow } from "@/components/TradeAdmin";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { getCustomTrades, getOfficialTrades, getTradeOf } from "@/lib/trades";
import { deleteProfile } from "../publicar/actions";
import { adminDeleteJob, resolveReport, reviewVerification, setFeatured } from "./actions";

export const metadata: Metadata = { title: "Administración", robots: { index: false } };

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <main className="wrap py-6">
      <h1 className="mb-4 text-[1.3rem] font-bold">🛡️ Administración</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white shadow-card" />}>
        {searchParams.then((sp) => (
          <Admin
            q={typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : ""}
            deleted={sp.eliminado === "perfil"}
            promote={typeof sp.rubro === "string" && isCustomTrade(sp.rubro) ? sp.rubro : undefined}
          />
        ))}
      </Suspense>
    </main>
  );
}

const dateFmt = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "numeric" });
const section = "mb-4 rounded-lg bg-white p-4 shadow-card";

async function Admin({ q, deleted, promote }: { q: string; deleted: boolean; promote?: string }) {
  const session = await getSession();
  if (!isAdmin(session)) notFound();

  const now = new Date();
  const [pending, reports, featured, found, jobs, customTrades, official, usageRows, tradeOf] = await Promise.all([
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
    // Publicaciones: las que coinciden con la búsqueda (nombre o email), o las últimas actualizadas
    db.profile.findMany({
      where: q
        ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { user: { email: { contains: q, mode: "insensitive" } } }] }
        : undefined,
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: { id: true, name: true, trades: true, localidadNombre: true, featuredUntil: true, updatedAt: true },
    }),
    db.jobRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        trade: true,
        description: true,
        status: true,
        localidadNombre: true,
        createdAt: true,
        author: { select: { name: true } },
        _count: { select: { responses: true } },
      },
    }),
    getCustomTrades(),
    getOfficialTrades(),
    db.$queryRaw<{ t: string; n: bigint }[]>`SELECT t, COUNT(*) AS n FROM "Profile", unnest("trades") AS t GROUP BY t`,
    getTradeOf(),
  ]);
  const usage = new Map(usageRows.map((r) => [r.t, Number(r.n)]));

  return (
    <>
      {deleted && (
        <p role="status" className="mb-4 rounded-card bg-success/10 px-4 py-3 text-success">
          ✓ Eliminamos el perfil.
        </p>
      )}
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
      </section>

      <section className={section} id="publicaciones">
        <h2 className="mb-2 font-bold">Publicaciones</h2>
        <form className="mb-2 flex gap-2" action="/admin#publicaciones">
          <input name="q" defaultValue={q} placeholder="Buscar por nombre o email" className="field max-w-80" />
          <button className="btn btn-soft">Buscar</button>
          {q && (
            <Link href="/admin#publicaciones" className="btn btn-ghost">
              Limpiar
            </Link>
          )}
        </form>
        <p className="mb-1 text-[.82rem] text-muted">{q ? `Resultados para “${q}”` : "Últimas actualizadas"}</p>
        {!found.length && <p className="text-muted">No encontramos perfiles.</p>}
        {found.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 text-[.9rem] last:border-b-0">
            <span className="min-w-0">
              <Link href={`/profesional/${p.id}`} className="font-semibold">
                {p.name}
              </Link>{" "}
              <span className="text-muted">
                · {p.trades.map((t) => tradeOf(t).label).join(", ")} · {p.localidadNombre} · {dateFmt.format(p.updatedAt)}
              </span>
            </span>
            <span className="flex flex-wrap gap-1.5">
              <Link href={`/admin/perfil/${p.id}`} className="btn btn-soft btn-sm">
                ✏️ Editar
              </Link>
              <form action={setFeatured.bind(null, p.id, 30)}>
                <button className="btn btn-ghost btn-sm">{p.featuredUntil && p.featuredUntil > now ? "★ Renovar 30 días" : "★ Destacar 30 días"}</button>
              </form>
              <ConfirmButton
                action={deleteProfile.bind(null, p.id)}
                confirmText={`¿Eliminar el perfil de ${p.name}? Se borran sus fotos, referencias y reseñas. No se puede deshacer.`}
              >
                🗑️ Eliminar
              </ConfirmButton>
            </span>
          </div>
        ))}
      </section>

      <section className={section}>
        <h2 className="mb-2 font-bold">Pedidos de presupuesto recientes</h2>
        {!jobs.length && <p className="text-muted">No hay pedidos.</p>}
        {jobs.map((j) => (
          <div key={j.id} className="flex flex-wrap items-start justify-between gap-2 border-b border-line py-2 text-[.9rem] last:border-b-0">
            <div className="min-w-0 flex-1">
              <b>{tradeOf(j.trade).label}</b>{" "}
              <span className="text-muted">
                · {j.localidadNombre} · {j.author.name ?? "Usuario"} · {dateFmt.format(j.createdAt)} · {j._count.responses} respuestas
                {j.status === "CLOSED" && " · cerrado"}
              </span>
              <p className="line-clamp-2">{j.description}</p>
            </div>
            <ConfirmButton action={adminDeleteJob.bind(null, j.id)} confirmText="¿Eliminar este pedido y sus respuestas?">
              🗑️ Eliminar
            </ConfirmButton>
          </div>
        ))}
      </section>

      <section className={section} id="rubros">
        <h2 className="mb-1 font-bold">Rubros</h2>
        <p className="mb-3 text-[.85rem] text-muted">
          Los rubros oficiales aparecen en la grilla de categorías, en los menús y en los formularios, y tienen página propia (por ejemplo /maestro).
        </p>

        <h3 className="mb-1 text-[.9rem] font-semibold">Fijos del sitio</h3>
        <p className="mb-3 text-[.88rem]">
          {TRADES.map((t) => `${t.icon} ${t.label}`).join("   ")}
        </p>

        <h3 className="mb-1 text-[.9rem] font-semibold">Creados por la administración ({official.length})</h3>
        {!official.length && <p className="mb-2 text-[.88rem] text-muted">Todavía no hay. Creá el primero abajo.</p>}
        <div className="mb-3">
          {official.map((t) => (
            <OfficialTradeRow key={t.id} trade={t} count={usage.get(t.id) ?? 0} />
          ))}
        </div>

        <CreateTradeForm fromCustom={promote} />

        <h3 className="mt-4 mb-1 text-[.9rem] font-semibold">Escritos por profesionales ({customTrades.length})</h3>
        <p className="mb-2 text-[.82rem] text-muted">
          Si uno se repite o conviene tenerlo como categoría, hacelo oficial. Si es inapropiado, editá los perfiles que lo usan: cuando ninguno lo usa, desaparece.
        </p>
        {!customTrades.length && <p className="text-[.88rem] text-muted">Todavía nadie escribió un oficio propio.</p>}
        {customTrades.map((t) => (
          <div key={t.label} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-1.5 text-[.9rem] last:border-b-0">
            <Link href={`/?trade=${encodeURIComponent(t.label)}`}>
              {CUSTOM_TRADE_ICON} {t.label}
            </Link>
            <span className="flex items-center gap-2">
              <span className="text-muted">
                {t.count} perfil{t.count === 1 ? "" : "es"}
              </span>
              <Link href={`/admin?rubro=${encodeURIComponent(t.label)}#rubros`} className="btn btn-soft btn-sm">
                ⭐ Hacer oficial
              </Link>
            </span>
          </div>
        ))}
      </section>
    </>
  );
}
