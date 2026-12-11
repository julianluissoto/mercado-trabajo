import type { Metadata } from "next";
import { Suspense } from "react";
import SeoListing, { seoMetadata } from "@/components/SeoListing";

export async function generateMetadata({ params }: PageProps<"/[oficio]/[provincia]">): Promise<Metadata> {
  const { oficio, provincia } = await params;
  return seoMetadata(oficio, provincia);
}

export default function Page({ params }: PageProps<"/[oficio]/[provincia]">) {
  return (
    <main className="wrap py-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white shadow-card" />}>
        {params.then(({ oficio, provincia }) => (
          <SeoListing oficio={oficio} provincia={provincia} />
        ))}
      </Suspense>
    </main>
  );
}
