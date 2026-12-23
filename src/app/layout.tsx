import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, JetBrains_Mono, Manrope } from "next/font/google";
import Link from "next/link";
import { MobileBar, NavLinks, SectionNav, UploadButton, UserMenu } from "@/components/NavLinks";
import { SearchIconButton, SearchPalette } from "@/components/Search";
import { Logo } from "@/components/Icons";
import { getExtractor } from "@/lib/extraction";
import { auth } from "@/auth";
import { signOutAction } from "./auth-actions";
import "./globals.css";
import "./premium.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", weight: ["600", "700", "800"] });
const body = Manrope({ subsets: ["latin"], variable: "--font-body" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", weight: ["400", "600"] });

export const metadata: Metadata = {
  title: { default: "Nuvora · Tus gastos y tu ahorro", template: "%s · Nuvora" },
  description: "Gestor de gastos y ahorro a partir de tus tickets: presupuesto, suscripciones, garantías, reclamaciones, precios, metas y renta.",
};

export const viewport: Viewport = { themeColor: "#0a332e" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const simulated = getExtractor().name === "mock";
  const user = (await auth())?.user;
  if (!user?.id) {
    // Entrar y registrarse: sin menús ni datos.
    return (
      <html lang="es" className={`${display.variable} ${body.variable} ${mono.variable}`}>
        <body>
          <main className="container">{children}</main>
        </body>
      </html>
    );
  }
  return (
    <html lang="es" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>
        <header className="topbar">
          <div className="container">
            <Link href="/" className="brand" aria-label="Nuvora, ir al inicio">
              <Logo />
              <span className="wordmark">
                Nuvora<em>Premium</em>
              </span>
            </Link>
            <NavLinks />
            <div className="top-right">
              <SearchPalette />
              <SearchIconButton />
              <UploadButton />
              {simulated && (
                <span className="pill" title="La lectura de tickets está simulada: no se envía nada fuera de tu ordenador">
                  <span className="dot" />
                  Demo
                </span>
              )}
              <UserMenu name={user.name ?? user.email ?? "Tú"} email={user.email ?? ""} signOut={signOutAction} />
            </div>
          </div>
        </header>
        <SectionNav />
        <main className="container">{children}</main>
        <MobileBar />
      </body>
    </html>
  );
}
