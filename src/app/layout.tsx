import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Mercado Trabajo", template: "%s · Mercado Trabajo" },
  metadataBase: new URL(process.env.SITE_URL ?? process.env.AUTH_URL ?? "http://localhost:3000"),
  description:
    "Encontrá al profesional de oficio que necesitás: electricistas, plomeros, gasistas, aire acondicionado y más, con referencias y calificaciones reales.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body className="flex min-h-dvh flex-col">
        <Header />
        <div className="flex-1">{children}</div>
        <footer className="border-t border-line py-5 text-center text-[.85rem] text-muted">
          Mercado Trabajo · Argentina ·{" "}
          <Link href="/terminos" className="text-muted">
            Términos
          </Link>{" "}
          ·{" "}
          <Link href="/privacidad" className="text-muted">
            Privacidad
          </Link>{" "}
          ·{" "}
          <Link href="/pedidos/nuevo" className="text-muted">
            Pedir presupuesto
          </Link>
        </footer>
      </body>
    </html>
  );
}
