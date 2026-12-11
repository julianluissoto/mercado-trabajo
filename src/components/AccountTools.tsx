"use client";

import { useActionState, useTransition } from "react";
import { setNotifyEmail } from "@/app/cuenta/actions";
import { deleteAccount } from "@/app/publicar/actions";
import type { FormState } from "@/lib/profile-schema";

export function NotifyToggle({ enabled }: { enabled: boolean }) {
  const [pending, start] = useTransition();
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input
        type="checkbox"
        className="size-4 accent-brand"
        defaultChecked={enabled}
        disabled={pending}
        onChange={(e) => {
          const v = e.target.checked;
          start(() => setNotifyEmail(v));
        }}
      />
      Recibir avisos por email (reseñas nuevas, respuestas a pedidos, verificación)
    </label>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccount, { status: "idle" });
  return (
    <form action={action} className="grid gap-2" onSubmit={(e) => !confirm("Esto no se puede deshacer. ¿Eliminar tu cuenta?") && e.preventDefault()}>
      <label className="grid gap-1 text-[.9rem]">
        Escribí <b>ELIMINAR</b> para confirmar
        <input name="confirm" autoComplete="off" className="field max-w-60" />
      </label>
      {state.status === "error" && (
        <p role="alert" className="text-[.85rem] text-danger">
          {state.message}
        </p>
      )}
      <button className="btn btn-sm justify-self-start border-danger text-danger hover:bg-danger hover:text-white" disabled={pending}>
        {pending ? "Eliminando…" : "Eliminar mi cuenta"}
      </button>
    </form>
  );
}
