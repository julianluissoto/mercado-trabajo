import Image from "next/image";
import Link from "next/link";

// Punto único para la marca: si cambia el logo, se cambia acá y en public/brand/.
export default function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2 text-header-ink no-underline" aria-label="Mercado Trabajo, inicio">
      <Image src="/brand/logo-mark.png" alt="" width={56} height={40} priority className="h-10 w-auto drop-shadow-sm" />
      <span className="text-[1.05rem] leading-none font-extrabold tracking-tight whitespace-nowrap lowercase">
        mercado trabajo
      </span>
    </Link>
  );
}
