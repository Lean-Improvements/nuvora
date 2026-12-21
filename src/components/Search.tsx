"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { EXAMPLE_QUESTIONS, type Answer } from "@/lib/domain/ask";
import { SEARCH_PAGES } from "@/lib/nav";
import { ArrowRightIcon, BoxIcon, BuildingIcon, FileIcon, MessageIcon, SearchIcon, SparkIcon, XIcon } from "./Icons";

interface Hit {
  type: "page" | "merchant" | "product" | "search";
  label: string;
  hint: string;
  href: string;
}

/** Pregunta o busca: llama a /api/ask con un pequeño retardo mientras escribes. */
function useAsk(query: string) {
  const [state, setState] = useState<{ answer: Answer | null; hits: Hit[]; loading: boolean }>({ answer: null, hits: [], loading: false });
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setState({ answer: null, hits: [], loading: false });
      return;
    }
    setState((s) => ({ ...s, loading: true }));
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/ask?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const data = (await r.json()) as { answer: Answer | null; hits: Hit[] };
        setState({ ...data, loading: false });
      } catch {
        /* cancelada */
      }
    }, 220);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query]);
  return state;
}

function AnswerCard({ answer, onGo }: { answer: Answer; onGo?: () => void }) {
  return (
    <div className="answer" role="status">
      <span className="answer-ico">
        <SparkIcon />
      </span>
      <div className="answer-body">
        <b className="answer-title">{answer.title}</b>
        <p>{answer.text}</p>
        {answer.rows && answer.rows.length > 0 && (
          <ul className="answer-rows">
            {answer.rows.map((r) => (
              <li key={r.label}>
                <span>{r.label}</span>
                <em>{r.value}</em>
              </li>
            ))}
          </ul>
        )}
        {answer.href && (
          <Link href={answer.href} className="answer-link" onClick={onGo}>
            {answer.href.startsWith("/ingresos") ? "Ver ingresos" : "Ver los gastos"} <ArrowRightIcon />
          </Link>
        )}
      </div>
    </div>
  );
}

const HIT_ICON = { page: ArrowRightIcon, merchant: BuildingIcon, product: BoxIcon, search: FileIcon };

/** Buscador global (Ctrl+K o /): páginas, comercios, productos y preguntas sobre tus gastos. */
export function SearchPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { answer, hits, loading } = useAsk(open ? q : "");

  const close = useCallback(() => {
    setOpen(false);
    setQ("");
    setActive(0);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.closest("input, textarea, select, [contenteditable]") !== null);
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("nuvora:search", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("nuvora:search", onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 10);
  }, [open]);

  const list: Hit[] = q.trim()
    ? hits
    : SEARCH_PAGES.map((p) => ({ type: "page" as const, label: p.label, hint: `${p.section} · ${p.hint}`, href: p.href }));
  useEffect(() => setActive(0), [q, hits.length]);

  const go = (href: string) => {
    close();
    router.push(href);
  };

  if (!open)
    return (
      <button type="button" className="search-trigger" onClick={() => setOpen(true)} aria-label="Buscar o preguntar (Ctrl+K)">
        <SearchIcon />
        <span className="ph">Buscar o preguntar…</span>
        <kbd>Ctrl K</kbd>
      </button>
    );

  return (
    <>
      <button type="button" className="search-trigger" aria-hidden="true" tabIndex={-1}>
        <SearchIcon />
        <span className="ph">Buscar o preguntar…</span>
        <kbd>Ctrl K</kbd>
      </button>
      <div className="palette-backdrop" onClick={close} />
      <div className="palette" role="dialog" aria-modal="true" aria-label="Buscar o preguntar">
        <div className="palette-input">
          <SearchIcon />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Busca una sección, un comercio… o pregunta «¿cuánto gasté en el súper?»"
            aria-label="Buscar o preguntar"
            onKeyDown={(e) => {
              if (e.key === "Escape") close();
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, list.length - 1));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              }
              if (e.key === "Enter" && list[active]) go(list[active].href);
            }}
          />
          {loading && <span className="spinner" aria-hidden="true" />}
          <button type="button" className="icon-btn" onClick={close} aria-label="Cerrar">
            <XIcon />
          </button>
        </div>
        <div className="palette-body">
          {answer && <AnswerCard answer={answer} onGo={close} />}
          {!q.trim() && (
            <div className="palette-examples">
              <span className="kicker">
                <MessageIcon /> Pregunta a Nuvora
              </span>
              <div className="chips-row">
                {EXAMPLE_QUESTIONS.map((x) => (
                  <button key={x} type="button" className="suggest" onClick={() => setQ(x)}>
                    {x}
                  </button>
                ))}
              </div>
              <span className="kicker">Ir a</span>
            </div>
          )}
          <ul className="palette-list" role="listbox">
            {list.map((h, i) => {
              const Icon = HIT_ICON[h.type];
              return (
                <li key={`${h.type}-${h.href}-${h.label}`} role="option" aria-selected={i === active}>
                  <button type="button" onMouseEnter={() => setActive(i)} onClick={() => go(h.href)}>
                    <Icon />
                    <span className="what">
                      <b>{h.label}</b>
                      <span>{h.hint}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="palette-foot">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> moverse · <kbd>Enter</kbd> abrir · <kbd>Esc</kbd> cerrar
          </span>
          <span>Las respuestas se calculan con tus tickets, sin enviar nada fuera.</span>
        </div>
      </div>
    </>
  );
}

/** Botón de buscar para el móvil: abre el mismo buscador. */
export function SearchIconButton() {
  return (
    <button type="button" className="icon-btn search-mobile" aria-label="Buscar o preguntar" onClick={() => window.dispatchEvent(new Event("nuvora:search"))}>
      <SearchIcon />
    </button>
  );
}

/** Caja de preguntas de Inicio. */
export function AskBox() {
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const { answer, loading } = useAsk(asked);
  const submit = (text: string) => {
    setQ(text);
    setAsked(text);
  };
  return (
    <section className="card ask-box" aria-labelledby="ask-title">
      <div className="ask-head">
        <span className="ask-ico">
          <MessageIcon />
        </span>
        <div>
          <h2 id="ask-title">Pregunta a Nuvora</h2>
          <p className="muted">Sobre tus gastos, en tus palabras. Responde con tus tickets al céntimo.</p>
        </div>
      </div>
      <form
        className="ask-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit(q);
        }}
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="¿Cuánto gasté en restaurantes el mes pasado?" aria-label="Tu pregunta" />
        <button className="btn" type="submit" disabled={!q.trim() || loading}>
          {loading ? "Pensando…" : "Preguntar"}
        </button>
      </form>
      {asked && !loading && !answer && <p className="muted ask-miss">No he entendido la pregunta. Prueba con una de estas:</p>}
      {answer && <AnswerCard answer={answer} />}
      {(!answer || !asked) && (
        <div className="chips-row">
          {EXAMPLE_QUESTIONS.slice(0, 4).map((x) => (
            <button key={x} type="button" className="suggest" onClick={() => submit(x)}>
              {x}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
