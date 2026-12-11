import type { ProfileFormInitial } from "@/components/ProfileForm";
import { db } from "@/lib/db";

/** Perfil con lo que necesita el formulario de edición. */
export function loadEditableProfile(where: { id: string } | { userId: string }) {
  return db.profile.findUnique({
    where,
    include: {
      media: { orderBy: { createdAt: "asc" } },
      references: { orderBy: { name: "asc" } },
      user: { select: { email: true } },
    },
  });
}

type EditableProfile = NonNullable<Awaited<ReturnType<typeof loadEditableProfile>>>;

const localPhone = (phone: string) => phone.replace(/^\+54 9 /, "");

/** Valores iniciales del formulario: los del perfil existente, o vacíos para uno nuevo. */
export function profileFormInitial(profile: EditableProfile | null, defaultName = ""): ProfileFormInitial {
  if (!profile) {
    return {
      name: defaultName,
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
  }
  return {
    name: profile.name,
    phone: localPhone(profile.phone),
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
    references: profile.references.map((r) => ({ name: r.name, phone: localPhone(r.phone) })),
    refsConsent: profile.refsConsent,
    requestVerification: false,
    verificationStatus: profile.verificationStatus,
    verificationNote: profile.verificationNote,
  };
}
