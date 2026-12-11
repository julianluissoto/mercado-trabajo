import type { Session } from "next-auth";

/** Admins por email (variable ADMIN_EMAILS, separados por coma). */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

export const isAdmin = (session: Session | null) => isAdminEmail(session?.user?.email);
