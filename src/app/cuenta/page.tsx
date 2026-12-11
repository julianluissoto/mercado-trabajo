import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { DeleteAccountForm, NotifyToggle } from "@/components/AccountTools";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Mi cuenta", robots: { index: false } };

export default function CuentaPage() {
  return (
    <main className="wrap py-6">
      <div className="mx-auto max-w-180">
        <h1 className="mb-4 text-[1.3rem] font-bold">⚙️ Mi cuenta</h1>
        <Suspense fallback={<div className="h-72 animate-pulse rounded-card bg-white shadow-card" />}>
          <Cuenta />
        </Suspense>
      </div>
    </main>
  );
}

async function Cuenta() {
  const userId = await requireUserId("/cuenta");
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      notifyEmail: true,
      createdAt: true,
      profile: { select: { id: true } },
      _count: { select: { reviews: true, favorites: true, jobRequests: true } },
    },
  });
  const section = "rounded-lg bg-white p-4 shadow-card";
  return (
    <div className="grid gap-4">
      <section className={section}>
        <h2 className="mb-2 font-bold">Tus datos</h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[.92rem]">
          <dt className="text-muted">Nombre</dt>
          <dd>{user.name ?? "—"}</dd>
          <dt className="text-muted">Email</dt>
          <dd>{user.email}</dd>
          <dt className="text-muted">Perfil profesional</dt>
          <dd>{user.profile ? <Link href={`/profesional/${user.profile.id}`}>Publicado</Link> : <Link href="/publicar">No publicaste</Link>}</dd>
          <dt className="text-muted">Actividad</dt>
          <dd>
            {user._count.reviews} reseñas · {user._count.favorites} favoritos · {user._count.jobRequests} pedidos
          </dd>
        </dl>
        <p className="mt-2 text-[.85rem] text-muted">El nombre y la foto vienen de tu cuenta de Google.</p>
      </section>

      <section className={section}>
        <h2 className="mb-2 font-bold">Avisos</h2>
        <NotifyToggle enabled={user.notifyEmail} />
      </section>

      <section className={section}>
        <h2 className="mb-1 font-bold">Tus datos personales</h2>
        <p className="mb-2 text-[.9rem] text-muted">
          Según la Ley 25.326 podés acceder a tus datos, rectificarlos y pedir que los borremos. Más información en la{" "}
          <Link href="/privacidad">política de privacidad</Link>.
        </p>
        <a href="/api/cuenta/datos" download className="btn btn-soft btn-sm">
          ⬇️ Descargar mis datos (JSON)
        </a>
      </section>

      <section className={`${section} border border-danger/30`}>
        <h2 className="mb-1 font-bold text-danger">Eliminar cuenta</h2>
        <p className="mb-2 text-[.9rem] text-muted">
          Borra tu perfil profesional, tus reseñas, favoritos, pedidos y fotos. No se puede deshacer.
        </p>
        <DeleteAccountForm />
      </section>
    </div>
  );
}
