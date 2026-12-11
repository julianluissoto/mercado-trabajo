"use client";

import { useActionState, useTransition } from "react";
import { deleteJob, respondToJob, setJobStatus } from "@/app/pedidos/actions";
import type { SimpleState } from "@/lib/reviews";

/** Respuesta de un profesional a un pedido (en /mi-panel). */
export function JobRespondForm({ requestId, current }: { requestId: string; current?: string }) {
  const [state, action, pending] = useActionState<SimpleState, FormData>(respondToJob.bind(null, requestId), { status: "idle" });
  return (
    <form action={action} className="mt-2 grid gap-1.5">
      <textarea
        name="message"
        defaultValue={current}
        required
        minLength={10}
        maxLength={1000}
        className="field min-h-16 text-[.9rem]"
        placeholder="Ej.: Hola, puedo pasar mañana a la tarde. La visita no tiene cargo."
      />
      {state.status !== "idle" && (
        <p role="status" className={`text-[.82rem] ${state.status === "error" ? "text-danger" : "text-success"}`}>
          {state.message}
        </p>
      )}
      <button className="btn btn-primary btn-sm justify-self-end" disabled={pending}>
        {pending ? "Enviando…" : current ? "Actualizar respuesta" : "Responder"}
      </button>
    </form>
  );
}

/** Cerrar, reabrir o borrar un pedido propio (en /pedidos). */
export function JobOwnerButtons({ requestId, open }: { requestId: string; open: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex gap-2">
      <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => start(() => setJobStatus(requestId, open ? "CLOSED" : "OPEN"))}>
        {open ? "Cerrar pedido" : "Reabrir"}
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm text-danger"
        disabled={pending}
        onClick={() => confirm("¿Borrar el pedido y sus respuestas?") && start(() => deleteJob(requestId))}
      >
        Borrar
      </button>
    </div>
  );
}
