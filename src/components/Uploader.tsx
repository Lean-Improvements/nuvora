"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/format";
import { StatusChip } from "./StatusChip";
import { Avatar, ScanArt } from "./Supplier";
import { AlertIcon, ArrowRightIcon, CheckIcon, SparkIcon, UploadIcon } from "./Icons";
import { QuickCreateButton } from "./CatalogForms";

interface UploadResult {
  fileName: string;
  id?: string;
  status?: string;
  supplierName?: string | null;
  totalAmount?: number | null;
  category?: string;
  docType?: string;
  unknownMerchant?: boolean;
  createdMerchant?: { id: string; name: string } | null;
  articles?: { created: number; linked: number; pending: number };
  error?: string;
}

const AUTO_KEY = "nuvora.autoCreate";

const ACCEPT = "application/pdf,image/jpeg,image/png,image/tiff,image/webp";

export function Uploader() {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<UploadResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [autoCreate, setAutoCreate] = useState(false);

  // Preferencia del usuario: se recuerda en este navegador.
  useEffect(() => {
    try {
      setAutoCreate(localStorage.getItem(AUTO_KEY) === "1");
    } catch {}
  }, []);
  function toggleAuto(v: boolean) {
    setAutoCreate(v);
    try {
      localStorage.setItem(AUTO_KEY, v ? "1" : "0");
    } catch {}
  }

  async function upload(files: FileList | File[]) {
    const list = Array.from(files);
    if (list.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      list.forEach((f) => form.append("files", f));
      if (autoCreate) form.append("autoCreate", "1");
      const res = await fetch("/api/invoices", { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "No se pudieron subir los ficheros.");
      setResults((prev) => [...json.results, ...prev]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron subir los ficheros.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      <div
        className={`drop${over ? " over" : ""}${busy ? " busy" : ""}`}
        role="button"
        tabIndex={0}
        aria-label="Seleccionar tickets o facturas para subir"
        aria-busy={busy}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            input.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          upload(e.dataTransfer.files);
        }}
      >
        <div className="art">
          <ScanArt />
        </div>
        <strong>{busy ? "Leyendo…" : over ? "Suelta para leerlos" : "Arrastra aquí tus tickets y facturas"}</strong>
        <span className="hint">o haz clic para elegirlas. Puedes subir varias a la vez.</span>
        <span className="formats" aria-label="Formatos admitidos">
          <span>PDF</span>
          <span>JPG</span>
          <span>PNG</span>
          <span>TIFF</span>
          <span>WebP</span>
          <span>≤ 15 MB</span>
        </span>
        <span className="btn" aria-hidden="true">
          <UploadIcon /> Elegir ficheros
        </span>
        <input id="files" ref={input} type="file" multiple accept={ACCEPT} hidden onChange={(e) => e.target.files && upload(e.target.files)} />
      </div>

      <label className="switch-row">
        <input type="checkbox" role="switch" checked={autoCreate} onChange={(e) => toggleAuto(e.target.checked)} />
        <span className="switch" aria-hidden="true" />
        <span>
          <b>Dar de alta automáticamente los comercios y productos nuevos</b>
          <span className="muted">
            {autoCreate
              ? "Los comercios y productos que no tengas se crean solos con los datos del ticket."
              : "Si un ticket trae un comercio o producto que no tienes, te preguntaremos."}
          </span>
        </span>
      </label>

      {error && (
        <p className="msg err" style={{ marginTop: 12 }}>
          {error}
        </p>
      )}

      {results.length > 0 && (
        <div className="results" aria-live="polite">
          <h2>Recién subidos</h2>
          {results.map((r, i) =>
            r.error ? (
              <div key={`${r.fileName}-${i}`} className="card result failed fade-in">
                <span className="ico tone-warn">
                  <AlertIcon />
                </span>
                <span className="name">
                  <b>No se ha podido leer</b>
                  <span>{r.fileName}</span>
                </span>
                <span className="msg err">{r.error}</span>
              </div>
            ) : (
              <div key={`${r.id}-${i}`} className="card result fade-in">
                <Avatar name={r.supplierName} category={r.category ?? "Otros"} />
                <span className="name">
                  <b>{r.supplierName ?? "Comercio sin leer"}</b>
                  <span>{r.fileName}</span>
                </span>
                <span className="num" style={{ fontWeight: 700 }}>
                  {formatMoney(r.totalAmount)}
                </span>
                {r.status && <StatusChip status={r.status} />}
                <Link className="btn ghost sm" href={`/gastos/${r.id}`}>
                  Ver <ArrowRightIcon />
                </Link>
                <ResultExtras r={r} />
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}

/** Altas hechas y pendientes de un gasto recién subido. */
function ResultExtras({ r }: { r: UploadResult }) {
  const art = r.articles;
  if (!r.createdMerchant && !r.unknownMerchant && !art?.created && !art?.pending) return null;
  return (
    <div className="result-extra">
      {r.createdMerchant && (
        <span className="extra ok">
          <CheckIcon /> Comercio dado de alta: <Link href={`/comercios/${r.createdMerchant.id}`}>{r.createdMerchant.name}</Link>
        </span>
      )}
      {r.unknownMerchant && (
        <span className="extra ask">
          <SparkIcon />
          <span>
            Comercio nuevo: <b>{r.supplierName}</b>
          </span>
          <QuickCreateButton invoiceId={r.id!} />
          <Link className="btn ghost sm" href={`/comercios/nuevo?gasto=${r.id}`}>
            Revisar datos
          </Link>
        </span>
      )}
      {art && art.created > 0 && (
        <span className="extra ok">
          <CheckIcon /> {art.created === 1 ? "1 producto dado de alta" : `${art.created} productos dados de alta`}
        </span>
      )}
      {art && art.pending > 0 && (
        <span className="extra ask">
          <SparkIcon />
          <span>{art.pending === 1 ? "1 producto nuevo" : `${art.pending} productos nuevos`}</span>
          <Link className="btn ghost sm" href={`/gastos/${r.id}#productos`}>
            Revisar
          </Link>
        </span>
      )}
    </div>
  );
}
