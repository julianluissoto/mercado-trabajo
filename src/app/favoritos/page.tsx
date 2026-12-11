import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import ProfileGrid from "@/components/ProfileGrid";
import { favoriteProfiles } from "@/lib/profiles";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Favoritos", robots: { index: false } };

export default function FavoritosPage() {
  return (
    <main className="wrap py-6">
      <h1 className="mb-4 text-[1.3rem] font-bold">❤️ Mis favoritos</h1>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-card bg-white shadow-card" />}>
        <Favoritos />
      </Suspense>
    </main>
  );
}

async function Favoritos() {
  const userId = await requireUserId("/favoritos");
  const profiles = await favoriteProfiles(userId);
  return (
    <ProfileGrid
      profiles={profiles}
      empty={
        <>
          Todavía no guardaste profesionales. Tocá <b>🤍 Guardar</b> en un perfil para tenerlo a mano. <Link href="/">Ver profesionales</Link>
        </>
      }
    />
  );
}
