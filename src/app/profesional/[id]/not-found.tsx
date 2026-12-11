import Link from "next/link";

export default function ProfesionalNotFound() {
  return (
    <main className="wrap py-12 text-center">
      <h1 className="mb-2 text-xl font-bold">No encontramos ese profesional</h1>
      <p className="mb-5 text-muted">Puede que haya dado de baja su perfil o que el link esté mal.</p>
      <Link href="/" className="btn btn-primary">
        Ver todos los profesionales
      </Link>
    </main>
  );
}
