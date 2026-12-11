import type { Metadata } from "next";
import { Suspense } from "react";
import SeoListing, { seoMetadata } from "@/components/SeoListing";

export async function generateMetadata({ params }: PageProps<"/[oficio]/[provincia]/[localidad]">): Promise<Metadata> {
  const { oficio, provincia, localidad } = await params;
  return seoMetadata(oficio, provincia, localidad);
}

export default function Page({ params }: PageProps<"/[oficio]/[provincia]/[localidad]">) {
  return (
    <main className="wrap py-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white shadow-card" />}>
        {params.then(({ oficio, provincia, localidad }) => (
          <SeoListing oficio={oficio} provincia={provincia} localidad={localidad} />
        ))}
      </Suspense>
    </main>
  );
}
