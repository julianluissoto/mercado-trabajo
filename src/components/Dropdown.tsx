"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Desplegable sobre <details> que se cierra solo: al elegir una opción (link o botón),
 * al hacer clic afuera o con Escape. El header no se desmonta al navegar, así que
 * sin esto el menú quedaba abierto en la página nueva.
 */
export default function Dropdown({ summary, children, className = "" }: { summary: ReactNode; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = () => {
      if (ref.current) ref.current.open = false;
    };
    const onPointer = (e: PointerEvent) => {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && ref.current?.open) {
        close();
        ref.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <details
      ref={ref}
      className={className}
      // Elegir una opción del menú lo cierra (el clic en el <summary> lo sigue abriendo y cerrando)
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (!target.closest("summary") && target.closest("a, button")) ref.current!.open = false;
      }}
    >
      {summary}
      {children}
    </details>
  );
}
