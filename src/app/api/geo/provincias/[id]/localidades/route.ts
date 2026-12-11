import { getLocalidades, isProvinciaId } from "@/lib/georef";

export async function GET(_req: Request, ctx: RouteContext<"/api/geo/provincias/[id]/localidades">) {
  const { id } = await ctx.params;
  if (!isProvinciaId(id)) {
    return Response.json({ error: "Provincia inválida" }, { status: 400 });
  }
  try {
    return Response.json(await getLocalidades(id));
  } catch {
    return Response.json({ error: "No se pudieron cargar las localidades" }, { status: 502 });
  }
}
