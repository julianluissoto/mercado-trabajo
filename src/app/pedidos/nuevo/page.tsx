import type { Metadata } from "next";
import { Suspense } from "react";
import JobForm from "@/components/JobForm";
import { isValidTrade } from "@/lib/catalog";
import { getProvincias } from "@/lib/georef";
import { requireUserId } from "@/lib/session";
import { storageConfigured } from "@/lib/storage";
import { getCustomTrades, getMainTrades } from "@/lib/trades";

export const metadata: Metadata = { title: "Pedir presupuesto", robots: { index: false } };

export default function NuevoPedidoPage({ searchParams }: PageProps<"/pedidos/nuevo">) {
  return (
    <main className="wrap py-6">
      <div className="mx-auto max-w-180 rounded-lg bg-white p-5 shadow-card">
        <h1 className="mb-1 text-[1.3rem] font-bold">📝 Pedir presupuesto</h1>
        <p className="mb-4 text-muted">Describí el trabajo y te responden los profesionales que trabajan en tu zona.</p>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-page" />}>
          {searchParams.then(async (sp) => {
            await requireUserId("/pedidos/nuevo");
            const [provincias, custom, trades] = await Promise.all([
              getProvincias().catch(() => []),
              getCustomTrades().catch(() => []),
              getMainTrades(),
            ]);
            const customTrades = custom.map((t) => t.label);
            const trade = typeof sp.trade === "string" && isValidTrade(sp.trade) ? sp.trade : "";
            return (
              <JobForm provincias={provincias} defaultTrade={trade} trades={trades} customTrades={customTrades} uploadsEnabled={storageConfigured()} />
            );
          })}
        </Suspense>
      </div>
    </main>
  );
}
