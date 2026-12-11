"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleFavorite } from "@/app/profesional/[id]/actions";

/** Corazón de favoritos. Sin sesión, lleva a ingresar. */
export function FavoriteButton({ profileId, initial, loggedIn }: { profileId: string; initial: boolean; loggedIn: boolean }) {
  const [fav, setFav] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn btn-soft"
      aria-pressed={fav}
      disabled={pending}
      onClick={() => {
        if (!loggedIn) {
          router.push(`/ingresar?callbackUrl=${encodeURIComponent(location.pathname)}`);
          return;
        }
        setFav(!fav);
        start(async () => {
          const res = await toggleFavorite(profileId);
          if (!res.ok) {
            setFav(fav);
            alert(res.message);
          } else setFav(!!res.favorite);
        });
      }}
    >
      {fav ? "❤️ Guardado" : "🤍 Guardar"}
    </button>
  );
}

/** Compartir: menú nativo en el celular, o copia el link. */
export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-soft"
      onClick={async () => {
        const url = location.href.split("?")[0];
        if (navigator.share) {
          await navigator.share({ title, url }).catch(() => {});
          return;
        }
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? "✓ Link copiado" : "🔗 Compartir"}
    </button>
  );
}

/** Registra una visita al perfil (una por sesión del navegador). */
export function ViewBeacon({ profileId }: { profileId: string }) {
  useEffect(() => {
    const key = `visto:${profileId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    navigator.sendBeacon?.(`/api/perfil/${profileId}/vista`);
  }, [profileId]);
  return null;
}
