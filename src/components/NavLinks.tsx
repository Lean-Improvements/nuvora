"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { SECTIONS, sectionFor, type SectionIcon } from "@/lib/nav";
import { DownloadIcon, FolderIcon, HomeIcon, LockIcon, PiggyIcon, ReceiptIcon, SettingsIcon, TargetIcon, UploadIcon, UsersIcon, CartIcon } from "./Icons";

const ICONS: Record<SectionIcon, (p: { className?: string }) => React.ReactNode> = {
  home: HomeIcon,
  receipt: ReceiptIcon,
  target: TargetIcon,
  piggy: PiggyIcon,
  folder: FolderIcon,
};

function useSection() {
  const path = usePathname();
  return { path, current: sectionFor(path) };
}

/** Las cinco secciones, en la barra superior (escritorio). */
export function NavLinks() {
  const { current } = useSection();
  return (
    <nav className="nav" aria-label="Secciones">
      {SECTIONS.map((s) => {
        const Icon = ICONS[s.icon];
        const active = current?.section.key === s.key;
        return (
          <Link key={s.key} href={s.href} aria-current={active ? "page" : undefined}>
            <Icon />
            <span className="lbl">{s.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Pestañas de la sección actual, bajo la barra superior: siempre sabes dónde estás y qué hay al lado. */
export function SectionNav() {
  const { current } = useSection();
  if (!current || current.section.tabs.length === 0) return null;
  const { section, tab } = current;
  const Icon = ICONS[section.icon];
  return (
    <div className="section-nav">
      <div className="container">
        <Link href={section.href} className="section-name">
          <Icon />
          {section.label}
        </Link>
        <nav aria-label={`Pestañas de ${section.label}`} className="tabs-row">
          {section.tabs.map((t) => (
            <Link key={t.href} href={t.href} aria-current={tab?.href === t.href ? "page" : undefined} title={t.hint}>
              {t.label}
            </Link>
          ))}
        </nav>
        <span className="section-purpose">{section.purpose}</span>
      </div>
    </div>
  );
}

/** Barra inferior del móvil: las cinco secciones al alcance del pulgar, y subir en el centro. */
export function MobileBar() {
  const { current } = useSection();
  const [first, second, ...rest] = SECTIONS;
  const item = (s: (typeof SECTIONS)[number]) => {
    const Icon = ICONS[s.icon];
    return (
      <Link key={s.key} href={s.href} aria-current={current?.section.key === s.key ? "page" : undefined}>
        <Icon />
        <span>{s.label}</span>
      </Link>
    );
  };
  return (
    <nav className="mobile-bar" aria-label="Secciones">
      {item(first)}
      {item(second)}
      <Link href="/subir" className="fab" aria-label="Subir tickets">
        <UploadIcon />
      </Link>
      {rest.map(item)}
    </nav>
  );
}

export function UploadButton() {
  const path = usePathname();
  return (
    <Link href="/subir" className={`btn sm upload-btn${path.startsWith("/subir") ? " current" : ""}`} aria-label="Subir tickets">
      <UploadIcon /> <span className="lbl">Subir</span>
    </Link>
  );
}

/** Menú de usuario: personas, cuentas, privacidad y descargar los datos. */
export function UserMenu({ name, email, signOut }: { name: string; email: string; signOut: () => Promise<void> }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [path]);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) ref.current.open = false;
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  return (
    <details ref={ref} className="user-menu">
      <summary aria-label="Tu cuenta">
        <span className="me" aria-hidden="true">
          {initials}
        </span>
      </summary>
      <div className="nav-menu">
        <div className="who">
          <b>{name}</b>
          <span>{email}</span>
        </div>
        <Link href="/compartidos">
          <UsersIcon /> Personas con las que compartes
        </Link>
        <Link href="/amigos">
          <CartIcon /> Amigos y tu código
        </Link>
        <Link href="/cuentas">
          <SettingsIcon /> Tarjetas y cuentas
        </Link>
        <Link href="/ajustes">
          <LockIcon /> Privacidad y datos
        </Link>
        <a href="/api/export">
          <DownloadIcon /> Descargar mis datos
        </a>
        <form action={signOut}>
          <button className="signout">
            <LockIcon /> Salir
          </button>
        </form>
      </div>
    </details>
  );
}
