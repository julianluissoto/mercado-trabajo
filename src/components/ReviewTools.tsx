"use client";

import { useActionState, useState } from "react";
import { replyToReview, reportReview } from "@/app/profesional/[id]/actions";
import { REPORT_REASONS } from "@/lib/catalog";
import type { SimpleState } from "@/lib/reviews";

function Feedback({ state }: { state: SimpleState }) {
  if (state.status === "idle") return null;
  return (
    <p role={state.status === "error" ? "alert" : "status"} className={`text-[.82rem] ${state.status === "error" ? "text-danger" : "text-success"}`}>
      {state.message}
    </p>
  );
}

/** Respuesta del profesional a una reseña (solo la ve el dueño del perfil). */
export function ReplyForm({ reviewId, current }: { reviewId: string; current: string | null }) {
  const [state, action, pending] = useActionState<SimpleState, FormData>(replyToReview.bind(null, reviewId), { status: "idle" });
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button type="button" className="mt-1 cursor-pointer text-[.82rem] text-brand hover:underline" onClick={() => setOpen(true)}>
        {current ? "Editar respuesta" : "↩ Responder"}
      </button>
    );
  }
  return (
    <form action={action} className="mt-2 grid gap-1.5">
      <textarea name="reply" defaultValue={current ?? ""} maxLength={1000} className="field min-h-16 text-[.9rem]" placeholder="Tu respuesta pública…" />
      <Feedback state={state} />
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
          Cancelar
        </button>
        <button className="btn btn-primary btn-sm" disabled={pending}>
          {pending ? "Guardando…" : "Publicar respuesta"}
        </button>
      </div>
      {current && <p className="text-[.78rem] text-muted">Dejala vacía y publicá para borrarla.</p>}
    </form>
  );
}

/** Denunciar una reseña. */
export function ReportForm({ reviewId }: { reviewId: string }) {
  const [state, action, pending] = useActionState<SimpleState, FormData>(reportReview.bind(null, reviewId), { status: "idle" });
  if (state.status === "ok") return <Feedback state={state} />;
  return (
    <details className="mt-1 text-[.8rem]">
      <summary className="cursor-pointer text-muted hover:text-ink">Denunciar</summary>
      <form action={action} className="mt-1.5 grid max-w-100 gap-1.5">
        <select name="reason" required defaultValue="" className="field-select text-[.85rem]">
          <option value="" disabled>
            Motivo…
          </option>
          {REPORT_REASONS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
        <textarea name="details" maxLength={500} className="field min-h-12 text-[.85rem]" placeholder="Detalle (opcional)" />
        <Feedback state={state} />
        <button className="btn btn-soft btn-sm justify-self-start" disabled={pending}>
          {pending ? "Enviando…" : "Enviar denuncia"}
        </button>
      </form>
    </details>
  );
}
