import { describe, expect, it } from "vitest";
import { safeCallbackUrl, tradeOf } from "@/lib/catalog";
import { profileSchema, type ProfileInput } from "@/lib/profile-schema";
import { replySchema, reportSchema, reviewSchema } from "@/lib/reviews";

describe("reviewSchema", () => {
  it("acepta 1 a 5 estrellas y comentario de 5 a 1000", () => {
    expect(reviewSchema.parse({ stars: "4", text: "  Muy bueno  " })).toEqual({ stars: 4, text: "Muy bueno" });
  });
  it.each([
    [{ stars: "0", text: "Muy bueno" }],
    [{ stars: "6", text: "Muy bueno" }],
    [{ stars: "4.5", text: "Muy bueno" }],
    [{ stars: "", text: "Muy bueno" }],
    [{ stars: "4", text: "  ok  " }],
    [{ stars: "4", text: "x".repeat(1001) }],
  ])("rechaza %j", (input) => expect(reviewSchema.safeParse(input).success).toBe(false));
});

describe("respuestas y denuncias", () => {
  it("respuesta de 2 a 1000", () => {
    expect(replySchema.safeParse("Gracias!").success).toBe(true);
    expect(replySchema.safeParse(" ").success).toBe(false);
  });
  it("motivo de denuncia del catálogo", () => {
    expect(reportSchema.safeParse({ reason: "spam" }).success).toBe(true);
    expect(reportSchema.safeParse({ reason: "me cae mal" }).success).toBe(false);
  });
});

describe("profileSchema", () => {
  const valid: ProfileInput = {
    name: "Martín Gómez",
    phone: "0351 15 555-1234",
    trades: ["electricista", "electricista", "aire"],
    description: "Instalaciones eléctricas domiciliarias y comerciales, tableros y puesta a tierra.",
    provinciaId: "14",
    localidadId: "14014010",
    coverageKm: "20" as unknown as number,
    experienceYears: "",
    urgent24h: true,
    schedule: "Lun a Sáb",
    visitFeeMode: "monto",
    visitFeeAmount: "5000",
    paymentMethods: ["efectivo", "efectivo"],
    media: [],
    references: [{ name: "Laura Pérez", phone: "351 555-9876" }],
    refsConsent: true,
    requestVerification: false,
    acceptTerms: true,
  };
  it("normaliza y transforma", () => {
    const out = profileSchema.parse(valid);
    expect(out).toMatchObject({ phone: "+54 9 3515551234", trades: ["electricista", "aire"], coverageKm: 20, experienceYears: null, visitFee: 5000, paymentMethods: ["efectivo"] });
    expect(out.references[0].phone).toBe("+54 9 3515559876");
  });
  it("visita sin cargo = 0, no informa = null", () => {
    expect(profileSchema.parse({ ...valid, visitFeeMode: "sin-cargo" }).visitFee).toBe(0);
    expect(profileSchema.parse({ ...valid, visitFeeMode: "no-informa" }).visitFee).toBeNull();
  });
  it.each([
    ["más de 3 oficios", { trades: ["electricista", "plomero", "gasista", "pintor"] }],
    ["nombre de oficio de más de 40 caracteres", { trades: ["x".repeat(41)] }],
    ["referencias sin consentimiento", { refsConsent: false }],
    ["sin aceptar términos", { acceptTerms: false }],
    ["monto de visita vacío", { visitFeeAmount: "" }],
    ["radio mayor a 200 km", { coverageKm: 500 }],
    ["teléfono inválido", { phone: "123" }],
    ["foto con id y path", { media: [{ id: "a", path: "b", type: "OBRA" as const, caption: "" }] }],
  ])("rechaza: %s", (_, patch) => expect(profileSchema.safeParse({ ...valid, ...patch }).success).toBe(false));
});

describe("catalog", () => {
  it("safeCallbackUrl nunca sale del sitio", () => {
    expect(safeCallbackUrl("/profesional/abc?x=1#r")).toBe("/profesional/abc?x=1#r");
    expect(safeCallbackUrl("https://malo.com/robar")).toBe("/robar");
    expect(safeCallbackUrl("//malo.com/x")).toBe("/x");
    expect(safeCallbackUrl("javascript:alert(1)")).toBe("/");
    expect(safeCallbackUrl(undefined)).toBe("/");
  });
  it("tradeOf con id desconocido no rompe", () => expect(tradeOf("xyz").label).toBe("xyz"));
});
