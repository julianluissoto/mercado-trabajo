"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { deleteProfile, saveProfile } from "@/app/publicar/actions";
import { canonicalTrade, CUSTOM_TRADE_ICON, isCustomTrade, MATRICULA_TRADES, PAYMENT_METHODS, TRADES, type TradeInfo } from "@/lib/catalog";
import type { Provincia } from "@/lib/georef";
import type { FormState, ProfileFormValues } from "@/lib/profile-schema";
import LocationPicker from "./LocationPicker";
import PhotoPicker, { type PickedPhoto } from "./PhotoPicker";

type MediaMeta = { type: "CERTIFICADO" | "OBRA"; caption: string };

export type ProfileFormInitial = ProfileFormValues & {
  media: PickedPhoto<MediaMeta>[];
  verificationStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  verificationNote: string;
};

type Props = {
  initial: ProfileFormInitial;
  isEdit: boolean;
  provincias: Provincia[];
  /** Rubros oficiales creados por un admin (se suman a los clásicos). */
  officialTrades: TradeInfo[];
  /** Oficios creados por otros profesionales (de más a menos usados). */
  customTrades: string[];
  uploadsEnabled: boolean;
  /** Si está, un admin edita el perfil de otra persona. */
  adminProfileId?: string;
};

const label = "mb-1 block text-[.88rem] font-semibold";
const hint = "mt-1 text-[.8rem] text-muted";
const err = "mt-1 text-[.8rem] text-danger";

export default function ProfileForm({ initial, isEdit, provincias, officialTrades, customTrades, uploadsEnabled, adminProfileId }: Props) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(saveProfile, { status: "idle" });
  const [v, setV] = useState(initial);
  const [acceptTerms, setAcceptTerms] = useState(isEdit);
  const [deleting, startDelete] = useTransition();
  const [newTrade, setNewTrade] = useState("");
  const [newTradeError, setNewTradeError] = useState("");
  const set = <K extends keyof ProfileFormInitial>(k: K, value: ProfileFormInitial[K]) => setV((s) => ({ ...s, [k]: value }));
  const f: Record<string, string> = state.status === "error" ? (state.fields ?? {}) : {};

  const payload = {
    ...v,
    media: v.media.map((m) => ({ id: m.id, path: m.path, type: m.meta.type, caption: m.meta.caption })),
    acceptTerms,
  };
  const hasCert = v.media.some((m) => m.meta.type === "CERTIFICADO");
  const needsMatricula = v.trades.some((t) => (MATRICULA_TRADES as string[]).includes(t));

  const toggleTrade = (id: string) =>
    set("trades", v.trades.includes(id) ? v.trades.filter((x) => x !== id) : [...v.trades, id]);
  // Oficios propios: los que ya usan otros profesionales más los elegidos en este perfil
  const customOptions = [...new Set([...v.trades.filter(isCustomTrade), ...customTrades.slice(0, 30)])];
  const addTrade = () => {
    const c = canonicalTrade(newTrade, customOptions, officialTrades);
    if (!c) return setNewTradeError("Escribí entre 3 y 40 letras (por ejemplo: Maestra/o particular)");
    if (v.trades.length >= 3 && !v.trades.includes(c)) return setNewTradeError("Ya elegiste 3 oficios: quitá uno para agregar otro");
    if (!v.trades.includes(c)) set("trades", [...v.trades, c]);
    setNewTrade("");
    setNewTradeError("");
  };
  const tradeChip = (id: string, text: React.ReactNode) => {
    const on = v.trades.includes(id);
    return (
      <button
        key={id}
        type="button"
        aria-pressed={on}
        disabled={!on && v.trades.length >= 3}
        onClick={() => toggleTrade(id)}
        className={`btn btn-sm ${on ? "btn-primary" : ""} disabled:opacity-50`}
      >
        {text}
        {on && v.trades[0] === id && v.trades.length > 1 && <span className="text-[.7rem] opacity-80">(principal)</span>}
      </button>
    );
  };

  return (
    <form action={formAction} className="grid gap-1">
      <input type="hidden" name="payload" value={JSON.stringify(payload)} />
      {adminProfileId && <input type="hidden" name="profileId" value={adminProfileId} />}

      {state.status === "error" && (
        <p role="alert" className="mb-2 rounded-card bg-danger/10 px-3 py-2 text-[.9rem] text-danger">
          {state.message}
        </p>
      )}

      <Section title="Tus datos">
        <div className="grid grid-cols-2 gap-2.5 max-[560px]:grid-cols-1">
          <div>
            <label className={label} htmlFor="name">Nombre y apellido *</label>
            <input id="name" className="field" value={v.name} onChange={(e) => set("name", e.target.value)} maxLength={80} />
            {f.name && <p className={err}>{f.name}</p>}
          </div>
          <div>
            <label className={label} htmlFor="phone">Celular con WhatsApp *</label>
            <input id="phone" className="field" inputMode="tel" placeholder="351 555-1234" value={v.phone} onChange={(e) => set("phone", e.target.value)} />
            {f.phone ? <p className={err}>{f.phone}</p> : <p className={hint}>Código de área sin 0 y número sin 15. No se muestra en tu perfil: te contactan por WhatsApp.</p>}
          </div>
        </div>
      </Section>

      <Section title="Tu trabajo">
        <span className={label}>Oficios * <span className="font-normal text-muted">(hasta 3; el primero es el principal)</span></span>
        <div className="flex flex-wrap gap-2">
          {[...TRADES, ...officialTrades].map((t) => tradeChip(t.id, `${t.icon} ${t.label}`))}
        </div>
        {customOptions.length > 0 && (
          <>
            <p className="mt-3 mb-1 text-[.82rem] font-semibold text-muted">Otros oficios</p>
            <div className="flex flex-wrap gap-2">{customOptions.map((t) => tradeChip(t, `${CUSTOM_TRADE_ICON} ${t}`))}</div>
          </>
        )}
        <label className={`${label} mt-3`} htmlFor="newTrade">
          ¿No está tu oficio? <span className="font-normal text-muted">Escribilo y agregalo</span>
        </label>
        <div className="flex gap-2">
          <input
            id="newTrade"
            className="field max-w-80"
            placeholder="Ej.: Maestra/o particular"
            maxLength={40}
            value={newTrade}
            onChange={(e) => {
              setNewTrade(e.target.value);
              setNewTradeError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTrade();
              }
            }}
          />
          <button type="button" className="btn btn-soft" onClick={addTrade} disabled={!newTrade.trim()}>
            ＋ Agregar
          </button>
        </div>
        {newTradeError && <p className={err}>{newTradeError}</p>}
        {f.trades && <p className={err}>{f.trades}</p>}

        <label className={`${label} mt-3`} htmlFor="description">Descripción de tus servicios *</label>
        <textarea
          id="description"
          className="field min-h-28 resize-y"
          placeholder="Experiencia, qué trabajos hacés, si tenés matrícula, garantía…"
          value={v.description}
          maxLength={2000}
          onChange={(e) => set("description", e.target.value)}
        />
        <div className="flex justify-between">
          {f.description ? <p className={err}>{f.description}</p> : <span />}
          <span className="text-[.8rem] text-muted">{v.description.trim().length}/2000</span>
        </div>

        <div className="mt-2 grid grid-cols-3 gap-2.5 max-[560px]:grid-cols-1">
          <div>
            <label className={label} htmlFor="exp">Años de experiencia</label>
            <input id="exp" className="field" inputMode="numeric" value={v.experienceYears ?? ""} onChange={(e) => set("experienceYears", e.target.value.replace(/\D/g, ""))} />
            {f.experienceYears && <p className={err}>{f.experienceYears}</p>}
          </div>
          <div className="col-span-2 max-[560px]:col-span-1">
            <label className={label} htmlFor="schedule">Días y horarios</label>
            <input id="schedule" className="field" placeholder="Lun a Sáb de 8 a 18" maxLength={120} value={v.schedule} onChange={(e) => set("schedule", e.target.value)} />
          </div>
        </div>
        <label className="mt-2 flex cursor-pointer items-center gap-2 text-[.92rem]">
          <input type="checkbox" className="size-4 accent-brand" checked={v.urgent24h} onChange={(e) => set("urgent24h", e.target.checked)} />
          🚨 Atiendo urgencias las 24 horas
        </label>
      </Section>

      <Section title="Precio y pagos">
        <div className="grid grid-cols-2 gap-2.5 max-[560px]:grid-cols-1">
          <div>
            <label className={label} htmlFor="visit">Visita / presupuesto</label>
            <select id="visit" className="field" value={v.visitFeeMode} onChange={(e) => set("visitFeeMode", e.target.value as ProfileFormInitial["visitFeeMode"])}>
              <option value="no-informa">Prefiero no informarlo</option>
              <option value="sin-cargo">Sin cargo</option>
              <option value="monto">Tiene costo</option>
            </select>
          </div>
          {v.visitFeeMode === "monto" && (
            <div>
              <label className={label} htmlFor="fee">Costo de la visita ($)</label>
              <input id="fee" className="field" inputMode="numeric" value={v.visitFeeAmount ?? ""} onChange={(e) => set("visitFeeAmount", e.target.value.replace(/\D/g, ""))} />
              {f.visitFeeAmount && <p className={err}>{f.visitFeeAmount}</p>}
            </div>
          )}
        </div>
        <span className={`${label} mt-3`}>Medios de pago</span>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {PAYMENT_METHODS.map((p) => (
            <label key={p.id} className="flex cursor-pointer items-center gap-1.5 text-[.92rem]">
              <input
                type="checkbox"
                className="size-4 accent-brand"
                checked={v.paymentMethods.includes(p.id)}
                onChange={(e) => set("paymentMethods", e.target.checked ? [...v.paymentMethods, p.id] : v.paymentMethods.filter((x) => x !== p.id))}
              />
              {p.label}
            </label>
          ))}
        </div>
      </Section>

      <Section title="Dónde trabajás">
        <LocationPicker
          provincias={provincias}
          defaultProvinciaId={v.provinciaId || "14"}
          defaultLocalidadId={v.localidadId}
          required
          error={f.localidadId}
          onChange={({ provinciaId, localidadId }) => setV((s) => ({ ...s, provinciaId, localidadId }))}
        />
        <label className={`${label} mt-3`} htmlFor="coverage">
          Radio de trabajo: <span className="text-brand">{v.coverageKm} km</span>
        </label>
        <input
          id="coverage"
          type="range"
          min={1}
          max={100}
          step={1}
          value={v.coverageKm}
          onChange={(e) => set("coverageKm", Number(e.target.value))}
          className="w-full accent-brand"
        />
        <p className={hint}>Aparecés en las búsquedas de las localidades que estén dentro de este radio.</p>
      </Section>

      <Section title="Fotos de certificados y trabajos">
        <PhotoPicker<MediaMeta>
          kind="profile"
          max={12}
          enabled={uploadsEnabled}
          value={v.media}
          onChange={(media) => set("media", media)}
          newMeta={() => ({ type: "OBRA", caption: "" })}
          renderMeta={(p, update) => (
            <>
              <select className="field px-2 py-1 text-[.82rem]" value={p.meta.type} onChange={(e) => update({ ...p.meta, type: e.target.value as MediaMeta["type"] })}>
                <option value="OBRA">Obra / trabajo</option>
                <option value="CERTIFICADO">Certificado / matrícula</option>
              </select>
              <input className="field px-2 py-1 text-[.82rem]" placeholder="Descripción breve" maxLength={120} value={p.meta.caption} onChange={(e) => update({ ...p.meta, caption: e.target.value })} />
            </>
          )}
        />
        {f.media && <p className={err}>{f.media}</p>}

        <div className="mt-3 rounded-[10px] bg-brand-soft px-3 py-2.5 text-[.88rem]">
          <VerificationStatus status={v.verificationStatus} note={v.verificationNote} />
          {hasCert && (v.verificationStatus === "NONE" || v.verificationStatus === "REJECTED") && (
            <label className="mt-1.5 flex cursor-pointer items-center gap-2">
              <input type="checkbox" className="size-4 accent-brand" checked={v.requestVerification} onChange={(e) => set("requestVerification", e.target.checked)} />
              Pedir la insignia <b className="text-success">✓ Certificado verificado</b> (un admin revisa tus certificados)
            </label>
          )}
          {!hasCert && (
            <p className="text-muted">
              Subí una foto de tipo <b>Certificado / matrícula</b> para pedir la insignia de verificado
              {needsMatricula && " (para electricistas y gasistas la matrícula es obligatoria y genera mucha más confianza)"}.
            </p>
          )}
        </div>
      </Section>

      <Section title="Referencias">
        <p className={hint}>Clientes o comercios que puedan dar referencias de tu trabajo. Su teléfono solo lo ven usuarios registrados.</p>
        {v.references.map((r, i) => (
          <div key={i} className="mt-2 grid grid-cols-[1fr_1fr_auto] gap-2 max-[560px]:grid-cols-1">
            <input className="field" placeholder="Nombre" value={r.name} onChange={(e) => set("references", v.references.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            <input className="field" placeholder="Teléfono" inputMode="tel" value={r.phone} onChange={(e) => set("references", v.references.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)))} />
            <button type="button" className="btn btn-sm" aria-label="Quitar referencia" onClick={() => set("references", v.references.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
        {f.references && <p className={err}>{f.references}</p>}
        {v.references.length < 5 && (
          <button type="button" className="btn btn-sm mt-2 w-fit" onClick={() => set("references", [...v.references, { name: "", phone: "" }])}>
            ＋ Agregar referencia
          </button>
        )}
        {v.references.length > 0 && (
          <label className="mt-2 flex cursor-pointer items-start gap-2 text-[.88rem]">
            <input type="checkbox" className="mt-0.5 size-4 accent-brand" checked={v.refsConsent} onChange={(e) => set("refsConsent", e.target.checked)} />
            Confirmo que estas personas aceptaron que publique su nombre y teléfono como referencia.
          </label>
        )}
        {f.refsConsent && <p className={err}>{f.refsConsent}</p>}
      </Section>

      <label className="mt-3 flex cursor-pointer items-start gap-2 text-[.9rem]">
        <input type="checkbox" className="mt-0.5 size-4 accent-brand" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />
        <span>
          Acepto los <Link href="/terminos" target="_blank">términos y condiciones</Link> y la{" "}
          <Link href="/privacidad" target="_blank">política de privacidad</Link>.
        </span>
      </label>
      {f.acceptTerms && <p className={err}>{f.acceptTerms}</p>}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        {isEdit ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm text-danger"
            disabled={deleting || pending}
            onClick={() =>
              confirm(
                adminProfileId
                  ? "¿Eliminar este perfil? Se borran sus fotos, referencias y reseñas. No se puede deshacer."
                  : "¿Dar de baja tu perfil? Se borran tus fotos, referencias y las reseñas recibidas.",
              ) && startDelete(() => void deleteProfile(adminProfileId))
            }
          >
            {deleting ? "Eliminando…" : adminProfileId ? "🗑️ Eliminar perfil" : "Dar de baja mi perfil"}
          </button>
        ) : (
          <span />
        )}
        <button type="submit" className="btn btn-primary" disabled={pending || deleting}>
          {pending ? "Guardando…" : isEdit ? "Guardar cambios" : "Publicar mi perfil"}
        </button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="mt-3 rounded-card border border-line p-3.5">
      <legend className="px-1 text-[.95rem] font-bold">{title}</legend>
      {children}
    </fieldset>
  );
}

function VerificationStatus({ status, note }: { status: ProfileFormInitial["verificationStatus"]; note: string }) {
  if (status === "APPROVED") return <p className="font-semibold text-success">✓ Tu perfil tiene la insignia de certificado verificado.</p>;
  if (status === "PENDING") return <p>⏳ Tu pedido de verificación está pendiente de revisión.</p>;
  if (status === "REJECTED")
    return (
      <p className="text-danger">
        Tu pedido de verificación fue rechazado{note && `: ${note}`}. Podés subir otro certificado y volver a pedirla.
      </p>
    );
  return null;
}
