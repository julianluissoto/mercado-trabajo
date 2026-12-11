import { describe, expect, it } from "vitest";
import { filtersHref, hasPoint, parseFilters } from "@/lib/filters";

describe("parseFilters", () => {
  it("ignora valores inválidos", () => {
    const f = parseFilters({ trade: "astronauta", provincia: "x", localidad: "1", sort: "random", verified: "si" });
    expect(f).toMatchObject({ trade: "", provincia: "", localidad: "", sort: "rating", verified: false, lat: null });
  });
  it("acepta filtros válidos", () => {
    const f = parseFilters({ q: "  caño ", trade: "plomero", provincia: "14", localidad: "14014010", urgent: "1", sort: "distance" });
    expect(f).toMatchObject({ q: "caño", trade: "plomero", provincia: "14", localidad: "14014010", urgent: true, sort: "distance" });
    expect(hasPoint(f)).toBe(true);
  });
  it("la localidad necesita provincia", () => expect(parseFilters({ localidad: "14014010" }).localidad).toBe(""));
  it("'más cercanos' sin punto de referencia vuelve a calificación", () => expect(parseFilters({ sort: "distance" }).sort).toBe("rating"));
  it("cerca de mí: redondea y descarta coordenadas fuera de Argentina", () => {
    expect(parseFilters({ lat: "-31.41234", lon: "-64.18765" })).toMatchObject({ lat: -31.412, lon: -64.188 });
    expect(parseFilters({ lat: "40.7", lon: "-74" }).lat).toBeNull();
  });
  it("toma el primer valor si el parámetro viene repetido", () => expect(parseFilters({ trade: ["gasista", "pintor"] }).trade).toBe("gasista"));
});

describe("filtersHref", () => {
  const base = parseFilters({ trade: "gasista", provincia: "14", localidad: "14014010", sort: "reviews" });
  it("conserva filtros y aplica el cambio", () => {
    expect(filtersHref(base, { verified: true })).toBe("/?trade=gasista&provincia=14&localidad=14014010&verified=1&sort=reviews#profesionales");
  });
  it("cambiar la provincia limpia la localidad", () => {
    expect(filtersHref(base, { provincia: "02" })).toBe("/?trade=gasista&provincia=02&sort=reviews#profesionales");
  });
  it("sin filtros", () => expect(filtersHref(parseFilters({}), {})).toBe("/#profesionales"));
});
