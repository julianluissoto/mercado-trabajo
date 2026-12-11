import { describe, expect, it } from "vitest";
import { canonicalTrade, isCustomTrade, isValidTrade, tradeOf, type TradeInfo } from "@/lib/catalog";

describe("oficios propios", () => {
  const existing = ["Maestra/o particular", "Jardinero"];

  it("un clásico escrito de cualquier forma vuelve a su id", () => {
    expect(canonicalTrade("electricista")).toBe("electricista");
    expect(canonicalTrade("  Electricistas ")).toBe("electricista");
    expect(canonicalTrade("ALBAÑIL")).toBe("albanil");
    expect(canonicalTrade("aire acondicionado")).toBe("aire");
  });

  it("reutiliza un oficio propio existente sin importar mayúsculas ni tildes", () => {
    expect(canonicalTrade("maestra/o  particular", existing)).toBe("Maestra/o particular");
    expect(canonicalTrade("jardinéro", existing)).toBe("Jardinero");
  });

  it("crea uno nuevo con mayúscula inicial", () => {
    expect(canonicalTrade("cerrajero", existing)).toBe("Cerrajero");
    expect(canonicalTrade("técnico de PC")).toBe("Técnico de PC");
  });

  it("rechaza nombres inválidos", () => {
    expect(canonicalTrade("ab")).toBeNull();
    expect(canonicalTrade("!!!")).toBeNull();
    expect(canonicalTrade("<script>")).toBeNull();
    expect(canonicalTrade("x".repeat(41))).toBeNull();
  });

  it("los oficios propios nunca chocan con los ids clásicos", () => {
    expect(isCustomTrade("plomero")).toBe(false);
    expect(isCustomTrade("Cerrajero")).toBe(true);
    expect(isValidTrade("plomero")).toBe(true);
    expect(isValidTrade("Cerrajero")).toBe(true); // propio
    expect(isValidTrade("maestro")).toBe(true); // formato de id oficial
    expect(isValidTrade("<b>")).toBe(false);
  });

  it("tradeOf muestra el nombre del oficio propio", () => {
    expect(tradeOf("Cerrajero")).toMatchObject({ label: "Cerrajero", plural: "Cerrajero", icon: "🛠️" });
  });

  describe("rubros oficiales", () => {
    const official: TradeInfo[] = [{ id: "maestro", label: "Maestro", plural: "Maestros", icon: "📚" }];

    it("lo escrito a mano va al rubro oficial", () => {
      expect(canonicalTrade("maestro", [], official)).toBe("maestro");
      expect(canonicalTrade("Maestros", [], official)).toBe("maestro");
      expect(canonicalTrade("MAESTRO", ["Maestro"], official)).toBe("maestro");
    });

    it("tradeOf muestra nombre e ícono del oficial", () => {
      expect(tradeOf("maestro", official)).toMatchObject({ label: "Maestro", plural: "Maestros", icon: "📚" });
      expect(tradeOf("maestro")).toMatchObject({ label: "maestro" }); // sin la lista, no lo conoce
    });
  });
});
