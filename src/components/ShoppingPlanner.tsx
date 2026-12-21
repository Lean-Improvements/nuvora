"use client";

import { useMemo, useState } from "react";
import { planShopping, type BasketItem } from "@/lib/domain/shopping";
import { CartIcon, CheckIcon } from "./Icons";

const eur = (c: number) => `${(c / 100).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const qtyFmt = (q: number) => q.toLocaleString("es-ES", { maximumFractionDigits: 1 });

/** Lista de la compra: eliges cantidades y te dice en qué tienda (o tiendas) sale más barata. */
export function ShoppingPlanner({ items }: { items: BasketItem[] }) {
  const [qty, setQty] = useState<Record<string, number>>(() => Object.fromEntries(items.map((i) => [i.key, Math.max(1, Math.round(i.monthlyQty))])));
  const plan = useMemo(() => planShopping(items.map((i) => ({ key: i.key, name: i.name, qty: qty[i.key] ?? 0, offers: i.offers }))), [items, qty]);
  const set = (key: string, v: number) => setQty((q) => ({ ...q, [key]: Math.max(0, Math.min(99, v)) }));
  const chosen = items.filter((i) => (qty[i.key] ?? 0) > 0).length;

  return (
    <div className="planner">
      <section className="card list-card" aria-labelledby="basket-title">
        <div className="card-head">
          <h2 id="basket-title">Tu cesta habitual</h2>
          <span className="hint">Lo que compras casi todos los meses en varias tiendas. Cambia las cantidades.</span>
        </div>
        <ul className="basket">
          {items.map((i) => {
            const best = i.offers.reduce((a, b) => (b.price < a.price ? b : a));
            return (
              <li key={i.key} className={(qty[i.key] ?? 0) === 0 ? "off" : undefined}>
                <span className="what">
                  <b>{i.name}</b>
                  <span>
                    Desde {eur(best.price)} / {i.unit} en {best.merchantName}
                  </span>
                </span>
                <span className="qty-stepper" role="group" aria-label={`Cantidad de ${i.name}`}>
                  <button type="button" onClick={() => set(i.key, (qty[i.key] ?? 0) - 1)} aria-label="Menos">
                    −
                  </button>
                  <output>{qtyFmt(qty[i.key] ?? 0)}</output>
                  <button type="button" onClick={() => set(i.key, (qty[i.key] ?? 0) + 1)} aria-label="Más">
                    +
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card card-pad plan-result" aria-live="polite" aria-labelledby="plan-title">
        <div className="card-head">
          <h2 id="plan-title">
            <CartIcon className="h-ico" /> Dónde comprarla
          </h2>
          <span className="hint">
            {chosen} {chosen === 1 ? "producto" : "productos"}
          </span>
        </div>
        {chosen === 0 ? (
          <p className="muted">Añade algún producto a la lista.</p>
        ) : (
          <>
            {plan.best && (
              <div className="plan-best">
                <span className="kicker">Todo en una tienda</span>
                <b>{plan.best.merchantName}</b>
                <span className="big">{eur(plan.best.total)}</span>
              </div>
            )}
            <ol className="plan-shops">
              {plan.shops.map((s, idx) => (
                <li key={s.merchantKey} className={idx === 0 && s.missing.length === 0 ? "best" : undefined}>
                  <span className="store">{s.merchantName}</span>
                  <span className="num">{s.missing.length === 0 ? eur(s.total) : <span className="muted">no tiene {s.missing.length === 1 ? s.missing[0].toLowerCase() : `${s.missing.length} productos`}</span>}</span>
                </li>
              ))}
            </ol>
            {plan.split.byShop.length > 1 && (
              <div className="plan-split">
                <span className="kicker">
                  Repartiendo la compra · <b>{eur(plan.split.total)}</b>
                </span>
                {plan.split.byShop.map((s) => (
                  <p key={s.merchantKey}>
                    <CheckIcon /> <b>{s.merchantName}</b>: {s.items.map((i) => i.name.toLowerCase()).join(", ")} ({eur(s.total)})
                  </p>
                ))}
              </div>
            )}
            {plan.maxSaving > 0 && (
              <p className="plan-saving">
                Te ahorras hasta <b>{eur(plan.maxSaving)}</b> en cada compra frente a la tienda más cara.
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
