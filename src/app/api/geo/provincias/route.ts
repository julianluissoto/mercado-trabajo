import { getProvincias } from "@/lib/georef";

export async function GET() {
  try {
    return Response.json(await getProvincias());
  } catch {
    return Response.json({ error: "No se pudieron cargar las provincias" }, { status: 502 });
  }
}
