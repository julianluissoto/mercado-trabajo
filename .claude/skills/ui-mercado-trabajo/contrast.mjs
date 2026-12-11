// Contraste WCAG entre dos colores hex.
// Uso: node .claude/skills/ui-mercado-trabajo/contrast.mjs "#333333" "#ffe600"
const [a, b] = process.argv.slice(2);
const hex = (h) => {
  let s = String(h ?? "").replace("#", "").trim();
  if (s.length === 3) s = [...s].map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(s)) throw new Error(`Color inválido: ${h} (usá #rgb o #rrggbb)`);
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
};
const lum = (h) => {
  const [r, g, bl] = hex(h).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
};
const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
const ratio = (hi + 0.05) / (lo + 0.05);
const ok = (min) => (ratio >= min ? "✓" : "✗");
console.log(`${a} sobre ${b}: ${ratio.toFixed(2)}:1`);
console.log(`  ${ok(4.5)} texto normal (AA 4.5)   ${ok(3)} texto grande / bordes (AA 3)   ${ok(7)} AAA (7)`);
process.exit(ratio >= 4.5 ? 0 : 1);
