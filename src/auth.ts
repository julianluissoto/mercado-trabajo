import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";

/**
 * Auth.js v5 — único proveedor: Google.
 * Lee AUTH_SECRET, AUTH_GOOGLE_ID y AUTH_GOOGLE_SECRET del entorno.
 *
 * - El adapter crea User + Account en Supabase la primera vez que alguien ingresa.
 * - La sesión es JWT (cookie): no consulta la base en cada request.
 *   token.sub = User.id, y se expone como session.user.id.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  session: { strategy: "jwt" },
  providers: [Google],
  pages: { signIn: "/ingresar" },
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
