import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap py-16 text-center">
      <div className="text-6xl" aria-hidden="true">
        🧰
      </div>
      <h1 className="mt-3 text-[1.4rem] font-bold">No encontramos esta página</h1>
      <p className="mt-1 text-muted">Puede que el enlace esté mal escrito o que la página ya no exista.</p>
      <Link href="/" className="btn btn-primary mt-5">
        Ver profesionales
      </Link>
    </main>
  );
}
