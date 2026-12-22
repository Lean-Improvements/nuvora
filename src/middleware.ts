/** Sin sesión, todo lleva a /entrar salvo el propio registro y entrada. Ver authorized() en auth.config.ts. */
import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|icon.svg|favicon.ico).*)"],
};
