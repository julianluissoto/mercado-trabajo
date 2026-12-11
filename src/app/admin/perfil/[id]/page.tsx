import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProfileForm from "@/components/ProfileForm";
import { isAdmin } from "@/lib/admin";
import { getProvincias } from "@/lib/georef";
import { loadEditableProfile, profileFormInitial } from "@/lib/profile-form";
import { getSession } from "@/lib/session";
import { storageConfigured } from "@/lib/storage";
import { getCustomTrades, getOfficialTrades } from "@/lib/trades";

export const metadata: Metadata = { title: "Editar perfil (admin)", robots: { index: false } };

/** Un admin edita o elimina el perfil de cualquier profesional. */
export default function AdminEditProfilePage({ params }: PageProps<"/admin/perfil/[id]">) {
  return (
    <main className="wrap py-8">
      <div className="mx-auto max-w-180 rounded-lg bg-white shadow-card">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-white" aria-busy="true" />}>
          {params.then(({ id }) => (
            <Editor id={id} />
          ))}
        </Suspense>
      </div>
    </main>
  );
}

async function Editor({ id }: { id: string }) {
  const session = await getSession();
  if (!isAdmin(session)) notFound();

  const [profile, provincias, customTrades, officialTrades] = await Promise.all([
    loadEditableProfile({ id }),
    getProvincias().catch(() => []),
    getCustomTrades().catch(() => []),
    getOfficialTrades().catch(() => []),
  ]);
  if (!profile) notFound();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-brand-soft px-5 py-4">
        <div>
          <h1 className="text-[1.1rem] font-bold">🛡️ Editar perfil como admin</h1>
          <p className="text-[.82rem] text-muted">
            {profile.name} · {profile.user.email}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/profesional/${profile.id}`} className="btn btn-ghost btn-sm">
            Ver perfil
          </Link>
          <Link href="/admin" className="btn btn-ghost btn-sm">
            Volver
          </Link>
        </div>
      </div>
      <div className="p-5 pt-2">
        <ProfileForm
          initial={profileFormInitial(profile)}
          isEdit
          provincias={provincias}
          officialTrades={officialTrades}
          customTrades={customTrades.map((t) => t.label)}
          uploadsEnabled={storageConfigured()}
          adminProfileId={profile.id}
        />
      </div>
    </>
  );
}
