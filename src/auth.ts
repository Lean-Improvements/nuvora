/**
 * Cuentas de Nuvora: correo y contraseña, y Google si está configurado (AUTH_GOOGLE_ID y AUTH_GOOGLE_SECRET).
 * Sin adaptador: los usuarios viven en el modelo User y la sesión va en un JWT firmado con AUTH_SECRET.
 */
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "./auth.config";
import { rawPrisma } from "./lib/db";
import { verifyPassword } from "./lib/password";
import { normalizeEmail, userFromGoogle } from "./lib/users";

class BadCredentials extends CredentialsSignin {
  code = "credenciales";
}

class EmailNotVerified extends CredentialsSignin {
  code = "sin-verificar";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    ...authConfig.providers,
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const email = normalizeEmail(String(raw?.email ?? ""));
        const password = String(raw?.password ?? "");
        const user = email ? await rawPrisma.user.findUnique({ where: { email } }) : null;
        if (!user || !(await verifyPassword(password, user.passwordHash))) throw new BadCredentials();
        if (!user.emailVerified) throw new EmailNotVerified();
        return { id: user.id, name: user.name, email: user.email };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;
      // Solo correos que Google ha verificado: así nadie entra en una cuenta ajena con un correo falso.
      if (!profile?.email || profile.email_verified !== true || !account.providerAccountId) return false;
      await userFromGoogle({ googleId: account.providerAccountId, email: profile.email, name: profile.name ?? null, image: profile.picture ?? null });
      return true;
    },
    async jwt({ token, user, account }) {
      if (account?.provider === "google" && account.providerAccountId) {
        const u = await rawPrisma.user.findUnique({ where: { googleId: account.providerAccountId } });
        if (u) {
          token.uid = u.id;
          token.name = u.name;
          token.email = u.email;
        }
        return token;
      }
      if (user?.id) token.uid = user.id;
      return token;
    },
  },
});
