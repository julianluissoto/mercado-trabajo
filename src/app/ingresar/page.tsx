import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { getSession } from "@/lib/session";
import GoogleIcon from "@/components/GoogleIcon";
import { safeCallbackUrl } from "@/lib/catalog";

export const metadata: Metadata = { title: "Ingresar" };

export default function IngresarPage({ searchParams }: PageProps<"/ingresar">) {
  return (
    <main className="wrap grid place-items-center py-12">
      <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-[0_20px_60px_rgba(0,0,0,.12)]">
        <h1 className="mb-1 text-xl font-bold">Ingresar</h1>
        <p className="mb-5 text-muted">Ingresá para publicar tu perfil o dejar una reseña.</p>
        <Suspense fallback={<div className="h-12 animate-pulse rounded-card bg-page" />}>
          <GoogleButton searchParams={searchParams} />
        </Suspense>
        <p className="mt-4 text-center text-[.8rem] text-muted">Solo usamos tu nombre, email y foto de Google.</p>
      </div>
    </main>
  );
}

async function GoogleButton({ searchParams }: Pick<PageProps<"/ingresar">, "searchParams">) {
  const { callbackUrl, error } = await searchParams;
  const redirectTo = safeCallbackUrl(callbackUrl);

  // Si ya tiene sesión no tiene sentido mostrar el login.
  if (await getSession()) redirect(redirectTo);

  return (
    <>
      {error && (
        <p role="alert" className="mb-3 rounded-card bg-danger/10 px-3 py-2 text-[.88rem] text-danger">
          No pudimos iniciar sesión con Google. Probá de nuevo.
        </p>
      )}
      <form
        action={async () => {
          "use server";
          await signIn("google", { redirectTo });
        }}
      >
        <button type="submit" className="btn w-full justify-center py-3">
          <GoogleIcon /> Continuar con Google
        </button>
      </form>
    </>
  );
}
