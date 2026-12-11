import { describe, expect, it } from "vitest";
import { normalizePhone, telHref, waHref, waNumber } from "@/lib/phone";

describe("normalizePhone", () => {
  it.each([
    ["351 555-1234", "+54 9 3515551234"],
    ["0351 15 555-1234", "+54 9 3515551234"],
    ["+54 9 351 555 1234", "+54 9 3515551234"],
    ["+54 351 555-1234", "+54 9 3515551234"],
    ["011 15 4444-5555", "+54 9 1144445555"],
    ["+54 3541 55-4321", "+54 9 3541554321"],
  ])("%s → %s", (input, out) => expect(normalizePhone(input)).toBe(out));

  it.each(["", "1234", "abc", "351 555"])("rechaza %j", (input) => expect(normalizePhone(input)).toBeNull());
});

describe("links", () => {
  it("wa.me usa 549 + número nacional y codifica el texto", () => {
    expect(waNumber("+54 9 3515551234")).toBe("5493515551234");
    expect(waHref("+54 9 3515551234", "Hola Martín")).toBe("https://wa.me/5493515551234?text=Hola%20Mart%C3%ADn");
  });
  it("tel: sin el 9", () => expect(telHref("+54 9 3515551234")).toBe("tel:+543515551234"));
});
