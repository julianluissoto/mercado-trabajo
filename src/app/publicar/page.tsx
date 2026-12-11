import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import ProfileForm from "@/components/ProfileForm";
import { getProvincias } from "@/lib/georef";
import { loadEditableProfile, profileFormInitial } from "@/lib/profile-form";
import { getSession } from "@/lib/session";
import { storageConfigured } from "@/lib/storage";
import { getCustomTrades, getOfficialTrades } from "@/lib/trades";

export const metadata: Metadata = { title: "Publicar mi perfil", robots: { index: false } };

export default function PublicarPage() {
  return (
    <main className="wrap py-8">
      <div className="mx-auto max-w-180 rounded-lg bg-white shadow-card">
        <Suspense fallback={<FormSkeleton />}>
          <Form />
        </Suspense>
      </div>
    </main>
  );
}

async function Form() {
  // src/proxy.ts ya redirige, pero la validación de servidor es la que vale.
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) redirect("/ingresar?callbackUrl=/publicar");

  const [profile, provincias, customTrades, officialTrades] = await Promise.all([
    loadEditableProfile({ userId }),
    getProvincias().catch(() => []),
    getCustomTrades().catch(() => []),
    getOfficialTrades().catch(() => []),
  ]);

  return (
    <>
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h1 className="text-[1.1rem] font-bold">{profile ? "Editar mi perfil" : "Publicar mi perfil"}</h1>
        <span className="text-[.82rem] text-muted">{session.user?.email}</span>
      </div>
      <div className="p-5 pt-2">
        <ProfileForm
          initial={profileFormInitial(profile, session.user?.name ?? "")}
          isEdit={!!profile}
          provincias={provincias}
          officialTrades={officialTrades}
          customTrades={customTrades.map((t) => t.label)}
          uploadsEnabled={storageConfigured()}
        />
      </div>
    </>
  );
}

function FormSkeleton() {
  return (
    <div className="p-5" aria-busy="true">
      <div className="h-6 w-48 animate-pulse rounded bg-page" />
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="mt-4 h-28 animate-pulse rounded-card bg-page" />
      ))}
    </div>
  );
}
