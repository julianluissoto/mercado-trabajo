"use client";

import { useRef, type ReactNode } from "react";

/**
 * Menú hamburguesa para mobile (por debajo de 760px).
 * Usa <dialog> nativo: Escape cierra, el foco queda adentro y el fondo no se puede tocar.
 * El contenido (que depende de la sesión) llega como children desde el servidor.
 */
export default function MobileMenu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  // El scroll de la página se bloquea por CSS mientras el menú está abierto (body:has(dialog[open]) en globals.css)
  const open = () => ref.current?.showModal();
  const close = () => ref.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label="Abrir menú"
        aria-haspopup="dialog"
        className="hidden size-10 cursor-pointer items-center justify-center rounded-card hover:bg-white/30 max-nav:flex"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>

      <dialog
        ref={ref}
        aria-label="Menú"
        // Clic en el fondo (fuera del panel) o en cualquier link/botón del menú: cerrar.
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (target === e.currentTarget || target.closest("a")) close();
        }}
        onSubmit={close}
        className="m-0 h-dvh max-h-none w-[min(85vw,320px)] max-w-none overflow-y-auto bg-card p-0 text-ink shadow-[4px_0_24px_rgba(0,0,0,.25)] backdrop:bg-black/50 open:animate-menu-in motion-reduce:animate-none"
      >
        <button
          type="button"
          onClick={close}
          aria-label="Cerrar menú"
          className="absolute top-3 right-3 z-10 flex size-9 cursor-pointer items-center justify-center rounded-full text-header-ink hover:bg-white/40"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        {children}
      </dialog>
    </>
  );
}
