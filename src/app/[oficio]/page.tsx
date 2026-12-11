import type { Metadata } from "next";
import { Suspense } from "react";
import SeoListing, { seoMetadata } from "@/components/SeoListing";

export async function generateMetadata({ params }: PageProps<"/[oficio]">): Promise<Metadata> {
  const { oficio } = await params;
  return seoMetadata(oficio);
}

export default function Page({ params }: PageProps<"/[oficio]">) {
  return (
    <main className="wrap py-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white shadow-card" />}>
        {params.then(({ oficio }) => (
          <SeoListing oficio={oficio} />
        ))}
      </Suspense>
    </main>
  );
}
