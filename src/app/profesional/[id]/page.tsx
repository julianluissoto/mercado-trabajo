import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Avatar from "@/components/Avatar";
import { FavoriteButton, ShareButton, ViewBeacon } from "@/components/ProfileButtons";
import ReviewForm from "@/components/ReviewForm";
import { ReplyForm, ReportForm } from "@/components/ReviewTools";
import Stars from "@/components/Stars";
import { MATRICULA_TRADES, paymentLabel, type TradeId } from "@/lib/catalog";
import { getTradeOf } from "@/lib/trades";
import { db } from "@/lib/db";
import { hasContacted } from "@/lib/events";
import { siteUrl } from "@/lib/email";
import { telHref } from "@/lib/phone";
import { getProfile, type FullProfile } from "@/lib/profiles";
import { getSession } from "@/lib/session";
import { isAdmin } from "@/lib/admin";
import { ConfirmButton } from "@/components/AdminTools";
import { deleteProfile } from "@/app/publicar/actions";
import { adminDeleteReview } from "@/app/admin/actions";
import { publicUrl, storageConfigured } from "@/lib/storage";

export async function generateMetadata({ params }: PageProps<"/profesional/[id]">): Promise<Metadata> {
  const p = await getProfile((await params).id);
  if (!p) return { title: "Profesional no encontrado", robots: { index: false } };
  const tradeOf = await getTradeOf();
  const trades = p.trades.map((t) => tradeOf(t).label).join(", ");
  const title = `${p.name} · ${trades} en ${p.localidadNombre}`;
  const description = p.description.slice(0, 160);
  const image = p.media[0]?.url.startsWith("http") ? p.media[0].url : undefined;
  return {
    title,
    description,
    alternates: { canonical: `/profesional/${p.id}` },
    openGraph: { title, description, type: "profile", images: image ? [image] : undefined },
  };
}

export default function ProfesionalPage({ params, searchParams }: PageProps<"/profesional/[id]">) {
  return (
    <main className="wrap py-6">
      <Link href="/#profesionales" className="text-[.9rem] no-underline hover:underline">
        ← Volver al listado
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        {Promise.all([params, searchParams]).then(([{ id }, sp]) => (
          <Detail id={id} notice={sp.publicado ? "publicado" : sp.actualizado ? "actualizado" : null} />
        ))}
      </Suspense>
    </main>
  );
}

const dateFmt = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric" });
const money = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

async function Detail({ id, notice }: { id: string; notice: "publicado" | "actualizado" | null }) {
  const tradeOf = await getTradeOf();
  const [p, session] = await Promise.all([getProfile(id), getSession()]);
  if (!p) notFound();

  const userId = session?.user?.id;
  const isOwner = !!userId && userId === p.userId;
  const admin = isAdmin(session);
  const myReview = userId ? p.reviews.find((r) => r.authorId === userId) : undefined;
  const [isFavorite, contacted] = userId
    ? await Promise.all([
        db.favorite.count({ where: { userId, profileId: p.id } }).then(Boolean),
        isOwner ? false : hasContacted(p.id, userId),
      ])
    : [false, false];
  const callbackUrl = `/profesional/${p.id}`;
  const main = tradeOf(p.trades[0]);
  const verified = p.verificationStatus === "APPROVED";
  const needsMatricula = p.trades.some((t) => MATRICULA_TRADES.includes(t as TradeId));
  const featured = !!p.featuredUntil && p.featuredUntil > new Date();

  return (
    <>
      <JsonLd p={p} tradeLabels={p.trades.map((t) => tradeOf(t).label)} />
      {!isOwner && <ViewBeacon profileId={p.id} />}
      {notice && isOwner && (
        <p role="status" className="mx-auto mt-3 max-w-180 rounded-card bg-success/10 px-4 py-3 text-success">
          {notice === "publicado" ? "🎉 ¡Tu perfil ya está publicado!" : "✓ Guardamos los cambios de tu perfil."}
          {p.verificationStatus === "PENDING" && " Un administrador va a revisar tus certificados."}
        </p>
      )}
      {admin && (
        <div className="mx-auto mt-3 flex max-w-180 flex-wrap items-center justify-between gap-2 rounded-card border border-accent/40 bg-brand-soft px-4 py-2 text-[.9rem]">
          <span className="font-semibold">🛡️ Admin</span>
          <span className="flex gap-1.5">
            <Link href={`/admin/perfil/${p.id}`} className="btn btn-soft btn-sm">
              ✏️ Editar
            </Link>
            <ConfirmButton
              action={deleteProfile.bind(null, p.id)}
              confirmText={`¿Eliminar el perfil de ${p.name}? Se borran sus fotos, referencias y reseñas. No se puede deshacer.`}
            >
              🗑️ Eliminar perfil
            </ConfirmButton>
          </span>
        </div>
      )}
      <article className="mx-auto mt-3 max-w-180 overflow-hidden rounded-lg bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
          <h1 className="text-[1.1rem] font-bold">
            {main.icon} {p.trades.map((t) => tradeOf(t).label).join(" · ")}
          </h1>
          {isOwner ? (
            <div className="flex gap-2">
              <Link href="/mi-panel" className="btn btn-ghost btn-sm">
                📊 Mi panel
              </Link>
              <Link href="/publicar" className="btn btn-soft btn-sm">
                ✏️ Editar mi perfil
              </Link>
            </div>
          ) : (
            featured && <span className="rounded-[3px] bg-accent px-2 py-0.5 text-[.75rem] font-bold text-white">★ Destacado</span>
          )}
        </div>

        <div className="p-5">
          {/* Encabezado */}
          <div className="flex flex-wrap items-center gap-3.5">
            <Avatar name={p.name} image={p.user.image} size={64} />
            <div className="min-w-0 flex-1">
              <h2 className="text-[1.3rem] font-bold">{p.name}</h2>
              <div className="text-muted">
                📍 {p.localidadNombre}, {p.provinciaNombre} ·{" "}
                {p.ratingCount ? (
                  <>
                    <Stars value={p.ratingAvg} /> {p.ratingAvg.toFixed(1)} ({p.ratingCount})
                  </>
                ) : (
                  "Sin reseñas"
                )}
              </div>
              <div className="mt-1 flex flex-wrap gap-x-3 text-[.88rem] font-semibold">
                {verified && (
                  <span className="text-success">✓ {needsMatricula ? "Matrícula y certificados verificados" : "Certificado verificado"}</span>
                )}
                {p.urgent24h && <span className="text-danger">🚨 Urgencias 24 h</span>}
              </div>
            </div>
          </div>

          <p className="mt-4 whitespace-pre-line">{p.description}</p>

          {/* Contacto: solo WhatsApp. El número no viaja en el HTML: /api/contacto lo registra y redirige a wa.me */}
          <div className="my-4 flex flex-wrap gap-2">
            {!isOwner && (
              <a className="btn btn-primary" href={`/api/contacto/${p.id}`} target="_blank" rel="noopener nofollow">
                💬 Contactar por WhatsApp
              </a>
            )}
            {!isOwner && <FavoriteButton profileId={p.id} initial={isFavorite} loggedIn={!!userId} />}
            <ShareButton title={`${p.name} · ${main.label}`} />
          </div>

          <Block title="🧾 Servicio">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[.92rem]">
              <Info label="Zona de trabajo">Hasta {p.coverageKm} km desde {p.localidadNombre}</Info>
              {p.experienceYears != null && (
                <Info label="Experiencia">
                  {p.experienceYears} año{p.experienceYears !== 1 && "s"}
                </Info>
              )}
              {p.schedule && <Info label="Horarios">{p.schedule}</Info>}
              <Info label="Visita / presupuesto">
                {p.visitFee == null ? "Consultar" : p.visitFee === 0 ? "Sin cargo" : money.format(p.visitFee)}
              </Info>
              {p.paymentMethods.length > 0 && <Info label="Medios de pago">{p.paymentMethods.map(paymentLabel).join(", ")}</Info>}
              <Info label="Urgencias">{p.urgent24h ? "Atiende urgencias las 24 h" : "No atiende urgencias"}</Info>
            </dl>
          </Block>

          <Block title="📷 Certificados y obras de referencia">
            {p.media.length ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2.5">
                {p.media.map((m) => (
                  <figure key={m.id} className="overflow-hidden rounded-[10px] border border-line">
                    <a href={m.url} target="_blank" rel="noopener" className="relative block h-27.5">
                      <Image src={m.url} alt={m.caption} fill unoptimized={m.url.startsWith("data:")} sizes="200px" className="object-cover" />
                    </a>
                    <figcaption className="px-2 py-1.5 text-[.8rem] text-muted">
                      <b>{m.type === "CERTIFICADO" ? "Certificado" : "Obra"}</b>
                      {m.caption && ` · ${m.caption}`}
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <span className="text-muted">No cargó imágenes.</span>
            )}
          </Block>

          <Block title="👥 Referencias">
            {p.references.length ? (
              <>
                {p.references.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 border-b border-dashed border-line py-2 last:border-b-0">
                    <span>{r.name}</span>
                    {userId ? (
                      <a href={telHref(r.phone)}>{r.phone}</a>
                    ) : (
                      <span className="text-[.85rem] text-muted">Teléfono visible al ingresar</span>
                    )}
                  </div>
                ))}
                {!userId && (
                  <p className="mt-2 text-[.85rem]">
                    <Link href={`/ingresar?callbackUrl=${encodeURIComponent(callbackUrl)}`}>Ingresá</Link> para ver los teléfonos de las
                    referencias.
                  </p>
                )}
              </>
            ) : (
              <span className="text-muted">No cargó referencias.</span>
            )}
          </Block>

          <Block id="resenas" title="⭐ Calificaciones y comentarios">
            <Reviews p={p} userId={userId} isOwner={isOwner} admin={admin} />
            <div className="mt-3.5 border-t border-line pt-3 text-[.92rem]">
              {isOwner ? (
                <p className="text-muted">No podés calificar tu propio perfil. Podés responder cada reseña.</p>
              ) : !userId ? (
                <p>
                  <Link href={`/ingresar?callbackUrl=${encodeURIComponent(callbackUrl)}`}>Ingresá</Link> para dejar tu reseña.
                </p>
              ) : contacted || myReview ? (
                <ReviewForm
                  profileId={p.id}
                  uploadsEnabled={storageConfigured()}
                  existing={
                    myReview
                      ? { stars: myReview.stars, text: myReview.text, photos: myReview.photos.map((path) => ({ path, url: publicUrl(path) })) }
                      : null
                  }
                />
              ) : (
                <p className="text-muted">
                  Para que las opiniones sean reales, solo pueden opinar quienes contactaron al profesional desde Mercado Trabajo.
                  Tocá <b>Contactar por WhatsApp</b> y, cuando termine el trabajo, volvé para dejar tu reseña.
                </p>
              )}
            </div>
          </Block>
        </div>
      </article>
    </>
  );
}

function Reviews({ p, userId, isOwner, admin }: { p: FullProfile; userId?: string; isOwner: boolean; admin: boolean }) {
  if (!p.reviews.length) return <span className="text-muted">Todavía no hay reseñas.</span>;

  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, n: p.reviews.filter((r) => r.stars === s).length }));
  return (
    <>
      <div className="mb-2 flex items-center gap-4">
        <div>
          <div className="text-[2.2rem] leading-none font-extrabold">{p.ratingAvg.toFixed(1)}</div>
          <Stars value={p.ratingAvg} />
          <div className="text-[.8rem] text-muted">
            {p.ratingCount} reseña{p.ratingCount !== 1 && "s"}
          </div>
        </div>
        <div className="grid flex-1 gap-0.75">
          {dist.map((d) => (
            <div key={d.s} className="flex items-center gap-1.5 text-[.78rem] text-muted">
              {d.s}★
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                <span className="block h-full bg-accent" style={{ width: `${(d.n / p.reviews.length) * 100}%` }} />
              </span>
              {d.n}
            </div>
          ))}
        </div>
      </div>

      {p.reviews.map((r) => (
        <div key={r.id} className="border-b border-line py-2.5 last:border-b-0">
          <div className="flex justify-between gap-2 text-[.9rem]">
            <b>{r.author.name ?? "Usuario"}</b>
            <Stars value={r.stars} />
          </div>
          <div className="flex flex-wrap gap-x-2 text-[.78rem] text-muted">
            {dateFmt.format(r.updatedAt)}
            {r.contacted && <span className="font-semibold text-success">✓ Contactó por la plataforma</span>}
          </div>
          <p className="mt-1 text-[.92rem]">{r.text}</p>
          {r.photos.length > 0 && (
            <div className="mt-1.5 flex gap-1.5">
              {r.photos.map((path) => (
                <a key={path} href={publicUrl(path)} target="_blank" rel="noopener" className="relative block size-18 overflow-hidden rounded-md border border-line">
                  <Image src={publicUrl(path)} alt="Foto del trabajo" fill sizes="72px" className="object-cover" />
                </a>
              ))}
            </div>
          )}
          {r.reply && (
            <div className="mt-2 rounded-md border-l-3 border-brand bg-brand-soft px-3 py-2 text-[.88rem]">
              <b>Respuesta de {p.name.split(" ")[0]}</b>
              {r.repliedAt && <span className="text-[.75rem] text-muted"> · {dateFmt.format(r.repliedAt)}</span>}
              <p className="mt-0.5 whitespace-pre-line">{r.reply}</p>
            </div>
          )}
          {isOwner && <ReplyForm reviewId={r.id} current={r.reply} />}
          {userId && r.authorId !== userId && <ReportForm reviewId={r.id} />}
          {admin && (
            <ConfirmButton action={adminDeleteReview.bind(null, r.id)} confirmText="¿Borrar esta reseña? Se recalcula la calificación del perfil.">
              🛡️ Borrar reseña
            </ConfirmButton>
          )}
        </div>
      ))}
    </>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd>{children}</dd>
    </>
  );
}

function Block({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-3.5 scroll-mt-28 rounded-card border border-line p-3.5">
      <h3 className="mb-2.5 text-[.95rem] font-bold">{title}</h3>
      {children}
    </section>
  );
}

/** Datos estructurados (schema.org) para que Google muestre estrellas y zona. */
function JsonLd({ p, tradeLabels }: { p: FullProfile; tradeLabels: string[] }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${siteUrl()}/profesional/${p.id}`,
    name: p.name,
    description: p.description,
    url: `${siteUrl()}/profesional/${p.id}`,
    image: p.media.find((m) => m.url.startsWith("http"))?.url,
    address: { "@type": "PostalAddress", addressLocality: p.localidadNombre, addressRegion: p.provinciaNombre, addressCountry: "AR" },
    geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lon },
    areaServed: { "@type": "GeoCircle", geoMidpoint: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lon }, geoRadius: p.coverageKm * 1000 },
    knowsAbout: tradeLabels,
    ...(p.ratingCount
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.ratingAvg.toFixed(1), reviewCount: p.ratingCount, bestRating: 5, worstRating: 1 } }
      : {}),
  };
  // "<" escapado: el JSON no puede cerrar el <script>
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

function DetailSkeleton() {
  return (
    <div className="mx-auto mt-3 max-w-180 rounded-lg bg-white p-5 shadow-card" aria-busy="true">
      <div className="flex items-center gap-3.5">
        <div className="size-16 animate-pulse rounded-full bg-page" />
        <div className="h-6 w-48 animate-pulse rounded bg-page" />
      </div>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="mt-4 h-28 animate-pulse rounded-card bg-page" />
      ))}
    </div>
  );
}
