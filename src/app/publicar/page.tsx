import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import ProfileForm, { type ProfileFormInitial } from "@/components/ProfileForm";
import { db } from "@/lib/db";
import { getProvincias } from "@/lib/georef";
import { getSession } from "@/lib/session";
import { storageConfigured } from "@/lib/storage";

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

  const [profile, provincias] = await Promise.all([
    db.profile.findUnique({
      where: { userId },
      include: { media: { orderBy: { createdAt: "asc" } }, references: { orderBy: { name: "asc" } } },
    }),
    getProvincias().catch(() => []),
  ]);

  const initial: ProfileFormInitial = profile
    ? {
        name: profile.name,
        phone: profile.phone.replace(/^\+54 9 /, ""),
        trades: profile.trades,
        description: profile.description,
        provinciaId: profile.provinciaId,
        localidadId: profile.localidadId,
        coverageKm: profile.coverageKm,
        experienceYears: profile.experienceYears == null ? "" : String(profile.experienceYears),
        urgent24h: profile.urgent24h,
        schedule: profile.schedule,
        visitFeeMode: profile.visitFee == null ? "no-informa" : profile.visitFee === 0 ? "sin-cargo" : "monto",
        visitFeeAmount: profile.visitFee ? String(profile.visitFee) : "",
        paymentMethods: profile.paymentMethods,
        media: profile.media.map((m) => ({ key: m.id, id: m.id, preview: m.url, meta: { type: m.type, caption: m.caption } })),
        references: profile.references.map((r) => ({ name: r.name, phone: r.phone.replace(/^\+54 9 /, "") })),
        refsConsent: profile.refsConsent,
        requestVerification: false,
        verificationStatus: profile.verificationStatus,
        verificationNote: profile.verificationNote,
      }
    : {
        name: session.user?.name ?? "",
        phone: "",
        trades: [],
        description: "",
        provinciaId: "",
        localidadId: "",
        coverageKm: 15,
        experienceYears: "",
        urgent24h: false,
        schedule: "",
        visitFeeMode: "no-informa",
        visitFeeAmount: "",
        paymentMethods: [],
        media: [],
        references: [],
        refsConsent: false,
        requestVerification: true,
        verificationStatus: "NONE",
        verificationNote: "",
      };

  return (
    <>
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h1 className="text-[1.1rem] font-bold">{profile ? "Editar mi perfil" : "Publicar mi perfil"}</h1>
        <span className="text-[.82rem] text-muted">{session.user?.email}</span>
      </div>
      <div className="p-5 pt-2">
        <ProfileForm initial={initial} isEdit={!!profile} provincias={provincias} uploadsEnabled={storageConfigured()} />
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
