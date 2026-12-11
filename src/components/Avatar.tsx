import Image from "next/image";

const COLORS = ["#1f6f5c", "#c0703a", "#5560a8", "#a8455e", "#3d7ea6", "#7a6a2f", "#6b4c9a"];

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export const colorFor = (name: string) =>
  COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

/** Foto de Google si existe; si no, iniciales sobre color derivado del nombre (como en el boceto). */
export default function Avatar({ name, image, size = 34 }: { name: string; image?: string | null; size?: number }) {
  if (image) {
    return <Image src={image} alt="" width={size} height={size} className="flex-none rounded-full" />;
  }
  return (
    <span
      className="grid flex-none place-items-center rounded-full font-bold text-white"
      style={{ width: size, height: size, background: colorFor(name), fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
