import { after } from "next/server";
import { db } from "@/lib/db";

/**
 * Avisos por email con Resend (https://resend.com). Sin RESEND_API_KEY no se envía nada:
 * se registra en el log del servidor, así la app funciona igual en desarrollo.
 * Se mandan con after(): no demoran la respuesta al usuario.
 */
type Email = { to: string; subject: string; text: string };

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function siteUrl(): string {
  return (process.env.SITE_URL ?? process.env.AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

async function send({ to, subject, text }: Email) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Mercado Trabajo <onboarding@resend.dev>";
  if (!key) {
    console.info(`[email no enviado: falta RESEND_API_KEY] para=${to.replace(/(.).+@/, "$1***@")} asunto="${subject}"`);
    return;
  }
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#333">
    ${escapeHtml(text).replace(/\n/g, "<br>")}
    <p style="color:#737373;font-size:12px;margin-top:24px">Mercado Trabajo · Podés desactivar estos avisos en ${siteUrl()}/cuenta</p></div>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, text, html }),
  });
  if (!res.ok) console.error("Resend:", res.status, await res.text().catch(() => ""));
}

/** Envía a usuarios por id, solo a quienes tienen los avisos activados. Después de la respuesta. */
export function notifyUsers(userIds: string[], build: (name: string) => Omit<Email, "to">) {
  if (!userIds.length) return;
  after(async () => {
    try {
      const users = await db.user.findMany({
        where: { id: { in: userIds }, notifyEmail: true, NOT: { email: { endsWith: "@example.com" } } },
        select: { email: true, name: true },
      });
      await Promise.all(users.map((u) => send({ to: u.email, ...build(u.name?.split(" ")[0] ?? "") })));
    } catch (e) {
      console.error("No se pudieron enviar los avisos por email", e);
    }
  });
}
