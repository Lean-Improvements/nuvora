"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";

/** Campo que tenía el foco al aplicar los filtros, para devolvérselo cuando se vuelve a pintar. */
let refocus: { name: string; value: string } | null = null;

/** Campos que se aplican al dejar de escribir (el resto, al cambiar). */
const TYPED = new Set(["q", "min", "max"]);

/**
 * Formulario de filtros que se aplica solo: al cambiar un desplegable, una casilla o una fecha,
 * y al dejar de escribir en la búsqueda. Navega sin recargar la página y conserva el cursor.
 * Sin JavaScript sigue funcionando como un formulario GET normal con el botón «Filtrar».
 */
export function InvoiceFilterForm({ children, className, action }: { children: ReactNode; className?: string; action: string }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // El formulario se vuelve a montar al cambiar los filtros (lleva la query como key): recuperar el foco.
  useEffect(() => {
    if (!refocus || !form.current) return;
    const el = form.current.elements.namedItem(refocus.name);
    if (el instanceof HTMLInputElement) {
      el.focus();
      if (el.type === "search" || el.type === "text") el.setSelectionRange(el.value.length, el.value.length);
    }
    refocus = null;
  }, []);

  const apply = () => {
    const f = form.current;
    if (!f) return;
    if (timer.current) clearTimeout(timer.current);
    const params = new URLSearchParams();
    for (const [k, v] of new FormData(f)) {
      const s = String(v).trim();
      // Campos vacíos y el orden por defecto no ensucian la dirección. Cambiar un filtro vuelve a la página 1.
      if (!s || (k === "orden" && s === "fecha_desc")) continue;
      params.append(k, s);
    }
    const active = document.activeElement;
    refocus = active instanceof HTMLInputElement && active.form === f && TYPED.has(active.name) ? { name: active.name, value: active.value } : null;
    const qs = params.toString();
    router.replace(qs ? `${action}?${qs}` : action, { scroll: false });
  };

  return (
    <form
      ref={form}
      method="get"
      action={action}
      className={className}
      role="search"
      onChange={(e) => {
        const t = e.target as unknown as HTMLInputElement;
        if (!TYPED.has(t.name)) apply();
      }}
      onInput={(e) => {
        const t = e.target as unknown as HTMLInputElement;
        if (!TYPED.has(t.name)) return;
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(apply, 450);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
    >
      {children}
    </form>
  );
}
