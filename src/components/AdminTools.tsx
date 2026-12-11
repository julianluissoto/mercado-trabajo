"use client";

import { useTransition } from "react";

/** Botón de admin que pide confirmación antes de ejecutar una acción destructiva. */
export function ConfirmButton({
  action,
  confirmText,
  children,
  className = "btn btn-ghost btn-sm text-danger",
}: {
  action: () => Promise<unknown>;
  confirmText: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() =>
        confirm(confirmText) &&
        start(async () => {
          await action();
        })
      }
    >
      {pending ? "Eliminando…" : children}
    </button>
  );
}
