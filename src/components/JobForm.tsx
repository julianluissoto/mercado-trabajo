"use client";

import { useActionState, useState } from "react";
import { createJob } from "@/app/pedidos/actions";
import { CUSTOM_TRADE_ICON, type TradeInfo } from "@/lib/catalog";
import type { Provincia } from "@/lib/georef";
import type { FormState } from "@/lib/profile-schema";
import LocationPicker from "./LocationPicker";
import PhotoPicker, { type PickedPhoto } from "./PhotoPicker";

/** trades: clásicos + oficiales; customTrades: los escritos por profesionales. */
type Props = { provincias: Provincia[]; defaultTrade: string; trades: TradeInfo[]; customTrades: string[]; uploadsEnabled: boolean };

export default function JobForm({ provincias, defaultTrade, trades, customTrades, uploadsEnabled }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(createJob, { status: "idle" });
  const [photos, setPhotos] = useState<PickedPhoto<null>[]>([]);
  const f = state.status === "error" ? (state.fields ?? {}) : {};
  const err = (k: string) => f[k] && <p className="mt-1 text-[.82rem] text-danger">{f[k]}</p>;

  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1">
        <b className="text-[.92rem]">¿Qué profesional necesitás?</b>
        <select name="trade" defaultValue={defaultTrade} required className="field-select">
          <option value="" disabled>
            Elegí el oficio…
          </option>
          {trades.map((t) => (
            <option key={t.id} value={t.id}>
              {t.icon} {t.label}
            </option>
          ))}
          {customTrades.length > 0 && (
            <optgroup label="Otros oficios">
              {customTrades.map((t) => (
                <option key={t} value={t}>
                  {CUSTOM_TRADE_ICON} {t}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        {err("trade")}
      </label>

      <label className="grid gap-1">
        <b className="text-[.92rem]">Contá qué necesitás</b>
        <textarea
          name="description"
          required
          minLength={20}
          maxLength={2000}
          className="field min-h-28"
          placeholder="Ej.: Se me cortó la luz en la cocina y salta la térmica cuando enchufo la heladera. Casa de 2 ambientes."
        />
        {err("description")}
      </label>

      <div className="grid gap-1">
        <b className="text-[.92rem]">¿Dónde?</b>
        <LocationPicker provincias={provincias} required error={f.localidadId ?? f.provinciaId} />
      </div>

      <div className="grid gap-1">
        <b className="text-[.92rem]">Fotos (opcional)</b>
        <PhotoPicker<null> kind="job" max={3} value={photos} onChange={setPhotos} newMeta={() => null} enabled={uploadsEnabled} label="Subí fotos del problema" />
        <input type="hidden" name="photos" value={JSON.stringify(photos.map((p) => p.path))} />
        {err("photos")}
      </div>

      <p className="rounded-card bg-brand-soft px-3 py-2 text-[.85rem]">
        🔒 Tu teléfono no se publica. Los profesionales de la zona responden acá y vos elegís a quién escribirle por WhatsApp.
      </p>

      {state.status === "error" && (
        <p role="alert" className="rounded-card bg-danger/10 px-3 py-2 text-[.9rem] text-danger">
          {state.message}
        </p>
      )}
      <button className="btn btn-primary justify-self-end" disabled={pending}>
        {pending ? "Publicando…" : "Publicar pedido"}
      </button>
    </form>
  );
}
