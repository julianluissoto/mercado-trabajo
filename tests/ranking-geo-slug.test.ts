import { describe, expect, it } from "vitest";
import { boundingBox, distanceKm, formatKm, isArgentinaLatLon } from "@/lib/geo";
import { PRIOR_MEAN, ratingScore } from "@/lib/ranking";
import { localidadSlugs, slugify } from "@/lib/slug";

describe("ratingScore (promedio bayesiano)", () => {
  it("sin reseñas es 0", () => expect(ratingScore(0, 0)).toBe(0));
  it("una sola reseña de 5 no le gana a muchas de 4.8", () => {
    expect(ratingScore(5, 1)).toBeCloseTo(4.25);
    expect(ratingScore(4.8, 30)).toBeGreaterThan(ratingScore(5, 1));
  });
  it("con muchas reseñas tiende al promedio real", () => expect(ratingScore(3, 1000)).toBeCloseTo(3, 1));
  it("con pocas tiende a la media previa", () => expect(ratingScore(1, 1)).toBeGreaterThan(PRIOR_MEAN - 1));
});

describe("geo", () => {
  const cba = { lat: -31.4135, lon: -64.1811 };
  const carlosPaz = { lat: -31.4241, lon: -64.4978 };
  it("distancia Córdoba – Villa Carlos Paz ≈ 30 km", () => expect(distanceKm(cba, carlosPaz)).toBeGreaterThan(28));
  it("distancia a sí mismo es 0", () => expect(distanceKm(cba, cba)).toBe(0));
  it("la caja contiene puntos dentro del radio", () => {
    const b = boundingBox(cba, 40);
    expect(carlosPaz.lat).toBeGreaterThan(b.latMin);
    expect(carlosPaz.lon).toBeGreaterThan(b.lonMin);
  });
  it("valida coordenadas de Argentina", () => {
    expect(isArgentinaLatLon(cba.lat, cba.lon)).toBe(true);
    expect(isArgentinaLatLon(NaN, 0)).toBe(false);
    expect(isArgentinaLatLon(48.85, 2.35)).toBe(false);
  });
  it("formatKm", () => {
    expect(formatKm(0.4)).toBe("a menos de 1 km");
    expect(formatKm(12.6)).toBe("a 13 km");
  });
});

describe("slugs", () => {
  it("slugify", () => {
    expect(slugify("Villa Carlos Paz")).toBe("villa-carlos-paz");
    expect(slugify("Río Ceballos")).toBe("rio-ceballos");
    expect(slugify("Ciudad Autónoma de Buenos Aires")).toBe("ciudad-autonoma-de-buenos-aires");
  });
  it("nombres repetidos llevan el departamento", () => {
    const m = localidadSlugs([
      { nombre: "San José", departamento: "Tulumba" },
      { nombre: "San José", departamento: "San Javier" },
      { nombre: "Mendiolaza", departamento: "Colón" },
    ]);
    expect([...m.keys()]).toEqual(["san-jose-tulumba", "san-jose-san-javier", "mendiolaza"]);
  });
});
