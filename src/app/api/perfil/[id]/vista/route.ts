import { auth } from "@/auth";
import { isBot, logEvent } from "@/lib/events";
import { isProfileId } from "@/lib/profiles";

/** Beacon de visita (lo manda <ViewBeacon> una vez por sesión del navegador). */
export async function POST(req: Request, { params }: RouteContext<"/api/perfil/[id]/vista">) {
  const { id } = await params;
  if (isProfileId(id) && !isBot(req.headers.get("user-agent"))) {
    const session = await auth();
    await logEvent(id, "VIEW", session?.user?.id ?? null, 30);
  }
  return new Response(null, { status: 204 });
}
