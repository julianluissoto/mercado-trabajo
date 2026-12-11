"use client";

import { useActionState, useState, useTransition } from "react";
import { deleteReview, saveReview } from "@/app/profesional/[id]/actions";
import type { ReviewState } from "@/lib/reviews";
import PhotoPicker, { type PickedPhoto } from "./PhotoPicker";

const LABELS = ["", "Malo", "Regular", "Bueno", "Muy bueno", "Excelente"];
const MAX = 1000;

type Props = {
  profileId: string;
  existing: { stars: number; text: string; photos: { path: string; url: string }[] } | null;
  uploadsEnabled: boolean;
};

export default function ReviewForm({ profileId, existing, uploadsEnabled }: Props) {
  const [state, formAction, pending] = useActionState<ReviewState, FormData>(saveReview.bind(null, profileId), {
    status: "idle",
  });
  const [stars, setStars] = useState(existing?.stars ?? 0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState(existing?.text ?? "");
  const [photos, setPhotos] = useState<PickedPhoto<null>[]>(
    () => existing?.photos.map((p) => ({ key: p.path, path: p.path, preview: p.url, meta: null })) ?? [],
  );
  const [deleting, startDelete] = useTransition();
  const [deleteMsg, setDeleteMsg] = useState<ReviewState | null>(null);

  const shown = hover || stars;
  const fields = state.status === "error" ? state.fields : undefined;
  const feedback = deleteMsg ?? (state.status !== "idle" ? state : null);

  return (
    <form action={formAction} className="grid gap-2" onSubmit={() => setDeleteMsg(null)}>
      <b className="text-[.92rem]">{existing ? "Tu reseña" : "Dejá tu reseña"}</b>

      <div
        role="radiogroup"
        aria-label="Calificación"
        className="flex items-center gap-2"
        onMouseLeave={() => setHover(0)}
      >
        <div className="flex text-[1.7rem] leading-none select-none">
          {[1, 2, 3, 4, 5].map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={stars === v}
              aria-label={`${v} estrella${v > 1 ? "s" : ""}: ${LABELS[v]}`}
              onMouseEnter={() => setHover(v)}
              onFocus={() => setHover(v)}
              onBlur={() => setHover(0)}
              onClick={() => setStars(v)}
              className={`cursor-pointer px-0.5 transition-colors ${v <= shown ? "text-accent" : "text-[#ddd6fe]"}`}
            >
              ★
            </button>
          ))}
        </div>
        <span className="text-[.85rem] text-muted">{LABELS[shown]}</span>
        <input type="hidden" name="stars" value={stars || ""} />
      </div>
      {fields?.stars && <p className="text-[.82rem] text-danger">{fields.stars}</p>}

      <textarea
        name="text"
        className="field min-h-20 resize-y"
        placeholder="Contá cómo fue el trabajo…"
        maxLength={MAX}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-invalid={!!fields?.text}
      />
      <div className="flex justify-between text-[.8rem] text-muted">
        <span className="text-danger">{fields?.text}</span>
        <span>
          {text.trim().length}/{MAX}
        </span>
      </div>

      <details className="text-[.88rem]" open={photos.length > 0}>
        <summary className="cursor-pointer text-brand">📷 Agregar fotos del trabajo (opcional)</summary>
        <div className="mt-2">
          <PhotoPicker<null>
            kind="review"
            max={3}
            value={photos}
            onChange={setPhotos}
            newMeta={() => null}
            enabled={uploadsEnabled}
            label="Subí hasta 3 fotos del trabajo terminado"
          />
        </div>
      </details>
      <input type="hidden" name="photos" value={JSON.stringify(photos.map((p) => p.path))} />

      {feedback && (
        <p
          role={feedback.status === "error" ? "alert" : "status"}
          className={`rounded-card px-3 py-2 text-[.88rem] ${
            feedback.status === "error" ? "bg-danger/10 text-danger" : "bg-success/10 text-success"
          }`}
        >
          {feedback.status !== "idle" && feedback.message}
        </p>
      )}

      <div className="flex justify-end gap-2">
        {existing && (
          <button
            type="button"
            className="btn btn-ghost btn-sm text-danger"
            disabled={deleting || pending}
            onClick={() => {
              if (!confirm("¿Borrar tu reseña?")) return;
              startDelete(async () => {
                const res = await deleteReview(profileId);
                setDeleteMsg(res);
                if (res.status === "ok") {
                  setStars(0);
                  setText("");
                  setPhotos([]);
                }
              });
            }}
          >
            {deleting ? "Borrando…" : "Borrar"}
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={pending || deleting}>
          {pending ? "Publicando…" : existing ? "Actualizar reseña" : "Publicar reseña"}
        </button>
      </div>
    </form>
  );
}
