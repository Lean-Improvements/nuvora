"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { recalculateSavingsAction } from "@/app/savings-actions";
import { formatCents } from "@/lib/format";
import { RefreshIcon } from "./Icons";

/** Cada cuánto mira la página abierta si hay un cálculo nuevo. */
const POLL_MS = 4000;

interface Props {
  snapshotId: string;
  /** Fecha y hora ya formateadas en el servidor (hora de Madrid). */
  calculatedAtText: string;
  calculatedAtIso: string;
  reason: string;
  delta: { yearly: number; once: number } | null;
}

/**
 * Barra de estado de la sección Ahorro: cuándo se calculó, por qué, cuánto cambió y el botón
 * «Recalcular». Mientras la página está abierta, comprueba si hay un cálculo nuevo (por ejemplo,
 * al subir una factura en otra pestaña) y se actualiza sola.
 */
export function SavingsStatus({ snapshotId, calculatedAtText, calculatedAtIso, reason, delta }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [flash, setFlash] = useState(false);
  const known = useRef(snapshotId);
  const manual = useRef(false);

  // Cuando llega un cálculo nuevo que no ha pedido este botón, se avisa y se resalta.
  useEffect(() => {
    if (snapshotId === known.current) return;
    known.current = snapshotId;
    if (manual.current) {
      manual.current = false;
      return;
    }
    setMsg({ ok: true, text: `Actualizado automáticamente ${reason}.` });
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 2500);
    return () => clearTimeout(t);
  }, [snapshotId, reason]);

  useEffect(() => {
    let stopped = false;
    async function check() {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/savings/stamp", { cache: "no-store" });
        const stamp = (await res.json()) as { id: string } | null;
        if (!stopped && stamp && stamp.id !== known.current) router.refresh();
      } catch {
        // Sin conexión con el servidor: se reintenta en la siguiente vuelta.
      }
    }
    const timer = setInterval(check, POLL_MS);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [router]);

  const deltaText =
    delta && (delta.yearly !== 0 || delta.once !== 0)
      ? [delta.yearly ? `${formatCents(delta.yearly, true)} al año` : null, delta.once ? `${formatCents(delta.once, true)} a reclamar` : null]
          .filter(Boolean)
          .join(" · ")
      : null;

  return (
    <section className={`savings-status card${flash ? " flash" : ""}`} aria-live="polite">
      <div className="when">
        <span className="label">Último cálculo</span>
        <time dateTime={calculatedAtIso}>{calculatedAtText}</time>
        <span className="why">
          {reason.charAt(0).toUpperCase() + reason.slice(1)}
          {deltaText && <span className={`delta ${delta!.yearly + delta!.once < 0 ? "down" : "up"}`}>{deltaText} respecto al anterior</span>}
        </span>
      </div>
      <div className="actions">
        {msg && <span className={`msg ${msg.ok ? "ok" : "err"}`}>{msg.text}</span>}
        <button
          type="button"
          className="btn"
          disabled={pending}
          onClick={() =>
            start(async () => {
              manual.current = true;
              const r = await recalculateSavingsAction();
              setMsg({ ok: r.ok, text: r.message });
              router.refresh();
            })
          }
        >
          <RefreshIcon className={pending ? "spin" : undefined} /> {pending ? "Recalculando…" : "Recalcular"}
        </button>
      </div>
    </section>
  );
}
