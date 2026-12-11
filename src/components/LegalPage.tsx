export default function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="wrap py-6">
      <article className="mx-auto max-w-180 rounded-lg bg-white p-6 shadow-card [&_h2]:mt-5 [&_h2]:mb-1.5 [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_p]:mb-2 [&_ul]:mb-2">
        <h1 className="text-[1.4rem] font-bold">{title}</h1>
        <p className="text-[.85rem] text-muted">Última actualización: {updated}</p>
        <p className="my-3 rounded-card bg-brand-soft px-3 py-2 text-[.85rem]">
          ⚠️ Borrador: este texto es un modelo y tiene que revisarlo un abogado antes de publicar el sitio.
        </p>
        {children}
      </article>
    </main>
  );
}
