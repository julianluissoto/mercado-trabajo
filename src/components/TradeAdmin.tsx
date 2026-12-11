"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { createTrade, deleteTrade, updateTrade, type TradeFormState } from "@/app/admin/actions";
import type { TradeInfo } from "@/lib/catalog";

const ICONS = ["📚", "🧑‍🏫", "🔑", "🌱", "🧹", "💻", "📷", "🐶", "💇", "🚚", "🔧", "🪟", "🏊", "🎸", "🍰", "🩺"];

function Message({ state }: { state: TradeFormState }) {
  if (state.status === "idle") return null;
  return (
    <p role={state.status === "error" ? "alert" : "status"} className={`mt-1 text-[.85rem] ${state.status === "error" ? "text-danger" : "text-success"}`}>
      {state.message}
    </p>
  );
}

/** Nombre, plural e ícono (con sugerencias). */
function TradeFields({ initial }: { initial?: Partial<TradeInfo> }) {
  const [icon, setIcon] = useState(initial?.icon ?? "📚");
  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-[1fr_1fr_6rem] gap-2 max-[560px]:grid-cols-1">
        <label className="grid gap-1 text-[.85rem] font-semibold">
          Nombre
          <input name="label" required minLength={2} maxLength={40} defaultValue={initial?.label} placeholder="Maestro" className="field font-normal" />
        </label>
        <label className="grid gap-1 text-[.85rem] font-semibold">
          Plural <span className="sr-only">(para títulos)</span>
          <input name="plural" maxLength={60} defaultValue={initial?.plural} placeholder="Maestros" className="field font-normal" />
        </label>
        <label className="grid gap-1 text-[.85rem] font-semibold">
          Ícono
          <input name="icon" required maxLength={16} value={icon} onChange={(e) => setIcon(e.target.value)} className="field text-center text-[1.2rem]" />
        </label>
      </div>
      <div className="flex flex-wrap gap-1" aria-label="Íconos sugeridos">
        {ICONS.map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => setIcon(i)}
            aria-label={`Usar ${i}`}
            aria-pressed={icon === i}
            className={`grid size-9 cursor-pointer place-items-center rounded-full text-[1.1rem] ${icon === i ? "bg-brand-soft ring-2 ring-brand" : "hover:bg-brand-soft"}`}
          >
            {i}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Crear un rubro oficial (o ascender uno propio de los profesionales, con fromCustom). */
export function CreateTradeForm({ fromCustom }: { fromCustom?: string }) {
  const [state, action, pending] = useActionState(createTrade, { status: "idle" });
  return (
    <form action={action} key={fromCustom ?? "nuevo"} className="rounded-card border border-line p-3">
      <h3 className="mb-2 font-semibold">{fromCustom ? `Hacer oficial “${fromCustom}”` : "Nuevo rubro"}</h3>
      {fromCustom && (
        <>
          <input type="hidden" name="fromCustom" value={fromCustom} />
          <p className="mb-2 text-[.85rem] text-muted">Los perfiles y pedidos que usan “{fromCustom}” pasan al rubro nuevo.</p>
        </>
      )}
      <TradeFields initial={fromCustom ? { label: fromCustom, icon: "📚" } : undefined} />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button className="btn btn-primary btn-sm" disabled={pending}>
          {pending ? "Creando…" : "＋ Crear rubro"}
        </button>
        {fromCustom && (
          <Link href="/admin#rubros" className="btn btn-ghost btn-sm">
            Cancelar
          </Link>
        )}
      </div>
      <Message state={state} />
    </form>
  );
}

/** Un rubro oficial: se edita en el lugar o se borra (si nadie lo usa). */
export function OfficialTradeRow({ trade, count }: { trade: TradeInfo; count: number }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(updateTrade.bind(null, trade.id), { status: "idle" });
  const [delState, setDelState] = useState<TradeFormState>({ status: "idle" });
  const [deleting, startDelete] = useTransition();

  return (
    <div className="border-b border-line py-2 last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[.9rem]">
        <span>
          <span aria-hidden="true">{trade.icon}</span> <b>{trade.label}</b>{" "}
          <span className="text-muted">
            ({trade.plural}) · <Link href={`/${trade.id}`}>/{trade.id}</Link> · {count} perfil{count === 1 ? "" : "es"}
          </span>
        </span>
        <span className="flex gap-1.5">
          <button type="button" className="btn btn-soft btn-sm" onClick={() => setEditing((e) => !e)} aria-expanded={editing}>
            ✏️ {editing ? "Cerrar" : "Editar"}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm text-danger"
            disabled={deleting}
            onClick={() =>
              confirm(`¿Borrar el rubro ${trade.label}?`) &&
              startDelete(async () => {
                setDelState(await deleteTrade(trade.id));
              })
            }
          >
            {deleting ? "Borrando…" : "🗑️ Borrar"}
          </button>
        </span>
      </div>
      <Message state={delState} />
      {editing && (
        <form action={action} className="mt-2 rounded-card bg-page/60 p-3">
          <TradeFields initial={trade} />
          <button className="btn btn-primary btn-sm mt-2" disabled={pending}>
            {pending ? "Guardando…" : "Guardar cambios"}
          </button>
          <p className="mt-1 text-[.8rem] text-muted">La dirección /{trade.id} no cambia.</p>
          <Message state={state} />
        </form>
      )}
    </div>
  );
}
