"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Localidad, Provincia } from "@/lib/georef";

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

const MAX_RESULTS = 50;

type Props = {
  provincias: Provincia[];
  defaultProvinciaId?: string;
  defaultLocalidadId?: string;
  required?: boolean;
  /** Avisa cada cambio (localidadId vacío mientras no eligió de la lista). */
  onChange?: (value: { provinciaId: string; localidadId: string }) => void;
  error?: string;
};

/**
 * Selector de ubicación: provincia (select) + localidad (combobox con búsqueda).
 * Envía en el form los campos `provinciaId` y `localidadId`; el servidor los valida
 * con resolveUbicacion() de src/lib/georef.ts.
 */
export default function LocationPicker({
  provincias,
  defaultProvinciaId = "",
  defaultLocalidadId = "",
  required,
  onChange,
  error,
}: Props) {
  const uid = useId();
  const [provinciaId, setProvinciaId] = useState(defaultProvinciaId);
  const [localidades, setLocalidades] = useState<Localidad[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "error">(defaultProvinciaId ? "loading" : "idle");
  const [selected, setSelected] = useState<Localidad | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const pendingDefault = useRef(defaultLocalidadId);
  const listRef = useRef<HTMLUListElement>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  // Cargar localidades al cambiar de provincia ("loading" se setea en el onChange)
  useEffect(() => {
    if (!provinciaId) return;
    const ctrl = new AbortController();
    fetch(`/api/geo/provincias/${provinciaId}/localidades`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: Localidad[]) => {
        setLocalidades(data);
        setStatus("idle");
        const preset = data.find((l) => l.id === pendingDefault.current);
        pendingDefault.current = "";
        setSelected(preset ?? null);
        setQuery(preset?.nombre ?? "");
        if (preset) onChangeRef.current?.({ provinciaId, localidadId: preset.id });
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) {
          console.error("Localidades:", e);
          setStatus("error");
        }
      });
    return () => ctrl.abort();
  }, [provinciaId]);

  // Nombres repetidos dentro de la provincia → se muestra el departamento
  const repeated = useMemo(() => {
    const count = new Map<string, number>();
    localidades.forEach((l) => count.set(l.nombre, (count.get(l.nombre) ?? 0) + 1));
    return count;
  }, [localidades]);

  const results = useMemo(() => {
    const q = norm(query);
    if (!q || (selected && query === selected.nombre)) return localidades.slice(0, MAX_RESULTS);
    const starts: Localidad[] = [];
    const contains: Localidad[] = [];
    for (const l of localidades) {
      const n = norm(l.nombre);
      if (n.startsWith(q)) starts.push(l);
      else if (n.includes(q) || norm(l.departamento).includes(q)) contains.push(l);
    }
    return [...starts, ...contains].slice(0, MAX_RESULTS);
  }, [query, localidades, selected]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function choose(l: Localidad) {
    setSelected(l);
    setQuery(l.nombre);
    setOpen(false);
    onChange?.({ provinciaId, localidadId: l.id });
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && open && results[active]) {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const listId = `${uid}-list`;
  const disabled = !provinciaId || status !== "idle";
  const placeholder = !provinciaId
    ? "Elegí primero la provincia"
    : status === "loading"
      ? "Cargando localidades…"
      : status === "error"
        ? "No se pudieron cargar las localidades"
        : "Escribí para buscar tu localidad…";

  return (
    <div className="grid grid-cols-2 gap-2.5 max-[560px]:grid-cols-1">
      <div>
        <label htmlFor={`${uid}-prov`} className="mb-1 block text-[.88rem] font-semibold">
          Provincia{required && " *"}
        </label>
        <select
          id={`${uid}-prov`}
          name="provinciaId"
          className="field"
          value={provinciaId}
          required={required}
          onChange={(e) => {
            setProvinciaId(e.target.value);
            setLocalidades([]);
            setSelected(null);
            setQuery("");
            setStatus(e.target.value ? "loading" : "idle");
            onChange?.({ provinciaId: e.target.value, localidadId: "" });
          }}
        >
          <option value="">Elegí una provincia</option>
          {provincias.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="relative">
        <label htmlFor={`${uid}-loc`} className="mb-1 block text-[.88rem] font-semibold">
          Localidad{required && " *"}
        </label>
        <input
          id={`${uid}-loc`}
          className="field"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && results[active] ? `${uid}-opt-${active}` : undefined}
          autoComplete="off"
          disabled={disabled}
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (selected) onChange?.({ provinciaId, localidadId: "" });
            setSelected(null);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
        />
        {/* Valor real que viaja en el form; vacío si no eligió de la lista */}
        <input type="hidden" name="localidadId" value={selected?.id ?? ""} />
        {required && (
          // Bloquea el submit nativo si no eligió una localidad de la lista
          <input
            tabIndex={-1}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-4 h-px w-px opacity-0"
            required
            value={selected?.id ?? ""}
            onChange={() => {}}
            onInvalid={(e) =>
              (e.target as HTMLInputElement).setCustomValidity("Elegí tu localidad de la lista")
            }
          />
        )}

        {open && !disabled && (
          <ul
            id={listId}
            ref={listRef}
            role="listbox"
            className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-card border border-line bg-white py-1 shadow-card-hover"
          >
            {results.length === 0 ? (
              <li className="px-3 py-2 text-[.88rem] text-muted">No encontramos esa localidad.</li>
            ) : (
              results.map((l, i) => (
                <li
                  key={l.id}
                  id={`${uid}-opt-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(l)}
                  onMouseEnter={() => setActive(i)}
                  className={`flex cursor-pointer justify-between gap-2 px-3 py-2 text-[.92rem] ${i === active ? "bg-brand-soft text-brand" : ""}`}
                >
                  <span>{l.nombre}</span>
                  {(repeated.get(l.nombre) ?? 0) > 1 || i === active ? (
                    <span className="truncate text-[.8rem] text-muted">{l.departamento}</span>
                  ) : null}
                </li>
              ))
            )}
          </ul>
        )}
        {error && !selected && <p className="mt-1 text-[.8rem] text-danger">{error}</p>}
        {selected && (
          <p className="mt-1 text-[.8rem] text-muted">
            📍 {selected.nombre}, depto. {selected.departamento}
          </p>
        )}
      </div>
    </div>
  );
}
