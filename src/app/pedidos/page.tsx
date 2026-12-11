import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import Avatar from "@/components/Avatar";
import { JobOwnerButtons } from "@/components/JobTools";
import Stars from "@/components/Stars";
import { getTradeOf } from "@/lib/trades";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import { publicUrl } from "@/lib/storage";

export const metadata: Metadata = { title: "Mis pedidos", robots: { index: false } };

const dateFmt = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short" });

export default function PedidosPage({ searchParams }: PageProps<"/pedidos">) {
  return (
    <main className="wrap py-6">
      <div className="mx-auto max-w-180">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-[1.3rem] font-bold">📝 Mis pedidos de presupuesto</h1>
          <Link href="/pedidos/nuevo" className="btn btn-primary">
            ＋ Nuevo pedido
          </Link>
        </div>
        <Suspense fallback={<div className="h-48 animate-pulse rounded-card bg-white shadow-card" />}>
          {searchParams.then((sp) => (
            <Pedidos nuevo={typeof sp.nuevo === "string" ? sp.nuevo : ""} />
          ))}
        </Suspense>
      </div>
    </main>
  );
}

async function Pedidos({ nuevo }: { nuevo: string }) {
  const tradeOf = await getTradeOf();
  const userId = await requireUserId("/pedidos");
  const jobs = await db.jobRequest.findMany({
    where: { authorId: userId },
    orderBy: { createdAt: "desc" },
    include: {
      responses: {
        orderBy: { createdAt: "asc" },
        include: { profile: { select: { id: true, name: true, ratingAvg: true, ratingCount: true, verificationStatus: true, user: { select: { image: true } } } } },
      },
    },
  });

  if (!jobs.length) {
    return (
      <div className="rounded-card bg-white p-10 text-center text-muted shadow-card">
        Todavía no publicaste pedidos. Contá qué necesitás y te responden los profesionales de tu zona.
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {jobs.map((j) => {
        const t = tradeOf(j.trade);
        const open = j.status === "OPEN";
        return (
          <article key={j.id} className={`rounded-lg bg-white p-4 shadow-card ${j.id === nuevo ? "ring-2 ring-success" : ""}`}>
            {j.id === nuevo && <p className="mb-2 font-semibold text-success">✓ Publicamos tu pedido. Te avisamos por email cuando respondan.</p>}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-bold">
                  {t.icon} {t.label} · {j.localidadNombre}
                </h2>
                <div className="text-[.82rem] text-muted">
                  {dateFmt.format(j.createdAt)} · {open ? <span className="text-success">Abierto</span> : "Cerrado"}
                </div>
              </div>
              <JobOwnerButtons requestId={j.id} open={open} />
            </div>
            <p className="mt-2 whitespace-pre-line text-[.92rem]">{j.description}</p>
            {j.photos.length > 0 && (
              <div className="mt-2 flex gap-1.5">
                {j.photos.map((p) => (
                  <a key={p} href={publicUrl(p)} target="_blank" rel="noopener" className="relative block size-18 overflow-hidden rounded-md border border-line">
                    <Image src={publicUrl(p)} alt="" fill sizes="72px" className="object-cover" />
                  </a>
                ))}
              </div>
            )}

            <h3 className="mt-3 border-t border-line pt-3 text-[.92rem] font-bold">
              {j.responses.length ? `${j.responses.length} respuesta${j.responses.length > 1 ? "s" : ""}` : "Todavía no hay respuestas"}
            </h3>
            {j.responses.map((r) => (
              <div key={r.id} className="mt-2 rounded-card border border-line p-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Avatar name={r.profile.name} image={r.profile.user.image} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/profesional/${r.profile.id}`} className="font-semibold">
                      {r.profile.name}
                    </Link>
                    {r.profile.verificationStatus === "APPROVED" && <span className="text-success"> ✓</span>}
                    <div className="text-[.82rem] text-muted">
                      {r.profile.ratingCount ? (
                        <>
                          <Stars value={r.profile.ratingAvg} /> {r.profile.ratingAvg.toFixed(1)} ({r.profile.ratingCount})
                        </>
                      ) : (
                        "Sin reseñas"
                      )}
                    </div>
                  </div>
                  <a href={`/api/contacto/${r.profile.id}?origen=pedido`} target="_blank" rel="noopener nofollow" className="btn btn-primary btn-sm">
                    💬 WhatsApp
                  </a>
                </div>
                <p className="mt-2 text-[.9rem] whitespace-pre-line">{r.message}</p>
              </div>
            ))}
          </article>
        );
      })}
    </div>
  );
}
