import Image from "next/image";
import Link from "next/link";
import { formatKm } from "@/lib/geo";
import type { ProfileCardData } from "@/lib/profiles";
import Avatar from "./Avatar";
import Stars from "./Stars";

/** tradeLabel: nombre del oficio principal (lo resuelve ProfileGrid, que conoce los rubros oficiales). */
export default function ProfileCard({ p, tradeLabel }: { p: ProfileCardData; tradeLabel: string }) {
  const cover = p.media[0]?.url;
  const others = p.trades.slice(1);
  return (
    <Link
      href={`/profesional/${p.id}`}
      className={`block overflow-hidden rounded-card bg-card text-ink no-underline shadow-card transition-shadow hover:shadow-card-hover focus-visible:outline-2 focus-visible:outline-brand ${
        p.featured ? "ring-2 ring-accent" : ""
      }`}
    >
      <article>
        <div className="relative h-35 border-b border-line bg-brand-soft">
          {cover && (
            <Image src={cover} alt="" fill unoptimized={cover.startsWith("data:")} sizes="(max-width: 600px) 100vw, 280px" className="object-cover" />
          )}
          <span className="absolute top-2.5 left-2.5 rounded-[3px] bg-brand px-2 py-0.5 text-[.72rem] font-bold tracking-wide text-white uppercase">
            {tradeLabel}
            {others.length > 0 && ` +${others.length}`}
          </span>
          {p.featured && (
            <span className="absolute top-2.5 right-2.5 rounded-[3px] bg-accent px-2 py-0.5 text-[.72rem] font-bold text-white">
              ★ Destacado
            </span>
          )}
        </div>
        <div className="p-3.5">
          <div className="flex items-center gap-2.5">
            <Avatar name={p.name} image={p.user.image} />
            <div className="min-w-0">
              <h3 className="truncate font-bold">{p.name}</h3>
              <div className="truncate text-[.85rem] text-muted">
                📍 {p.localidadNombre}, {p.provinciaNombre}
                {p.distanceKm != null && <> · {formatKm(p.distanceKm)}</>}
              </div>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[.88rem]">
            {p.ratingCount ? (
              <>
                <Stars value={p.ratingAvg} />
                <b>{p.ratingAvg.toFixed(1)}</b>
                <span className="text-muted">({p.ratingCount})</span>
              </>
            ) : (
              <span className="text-muted">Sin reseñas todavía</span>
            )}
          </div>
          <p className="mt-2 line-clamp-2 text-[.9rem] text-muted">{p.description}</p>
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[.85rem] font-semibold">
            {p.verificationStatus === "APPROVED" && <span className="text-success">✓ Certificado verificado</span>}
            {p.urgent24h && <span className="text-danger">🚨 Urgencias 24 h</span>}
          </div>
        </div>
      </article>
    </Link>
  );
}
