/**
 * Configuración de Auth.js que también corre en el middleware (sin base de datos).
 * Los proveedores que tocan la base de datos se añaden en src/auth.ts.
 */
import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

/** Páginas que se ven sin haber entrado. */
export const PUBLIC_PATHS = ["/entrar", "/registro", "/verifica", "/verificar"];

export const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

export const authConfig = {
  pages: { signIn: "/entrar" },
  session: { strategy: "jwt" },
  trustHost: true,
  providers: googleEnabled ? [Google({ allowDangerousEmailAccountLinking: false })] : [],
  callbacks: {
    authorized({ auth, request }) {
      const path = request.nextUrl.pathname;
      const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
      if (isPublic) return true;
      return Boolean(auth?.user?.id);
    },
    jwt({ token, user }) {
      if (user?.id) token.uid = user.id;
      return token;
    },
    session({ session, token }) {
      if (typeof token.uid === "string") session.user.id = token.uid;
      return session;
    },
  },
} satisfies NextAuthConfig;
