import { MailIcon, ShieldIcon, TrendUpIcon } from "./Icons";

/**
 * Animación de Inicio: se escanea un ticket y, al pasar la luz por cada línea, sale lo que
 * Nuvora encuentra (una subida de precio, una garantía, un cobro de más). Al final el dinero
 * ahorrado cae como una moneda en tu meta. Solo CSS; con «reducir movimiento» se ve el final.
 */
export function HeroArt({ saved }: { saved: string }) {
  return (
    <div className="hero-scene" aria-hidden="true">
      <svg className="hs-ticket" viewBox="0 0 220 312">
        <defs>
          <linearGradient id="hs-paper" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#F1F6F4" />
          </linearGradient>
          <linearGradient id="hs-beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3CC7B1" stopOpacity="0" />
            <stop offset="1" stopColor="#3CC7B1" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        <path d="M14 8a8 8 0 0 1 8-8h176a8 8 0 0 1 8 8v290l-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8Z" fill="url(#hs-paper)" />
        <g className="hs-mono">
          <text x="110" y="34" textAnchor="middle" className="hs-shop">
            SUPERAHORRO
          </text>
          <text x="110" y="49" textAnchor="middle" className="hs-sub">
            Ticket T-1210 · 10/12/2026
          </text>
          <line x1="30" y1="62" x2="190" y2="62" className="hs-dash" />

          <rect className="hs-hl h1" x="24" y="76" width="172" height="20" rx="4" />
          <text x="32" y="90">Leche entera 6×0,99</text>
          <text x="188" y="90" textAnchor="end">5,94</text>

          <text x="32" y="114">Pan de molde</text>
          <text x="188" y="114" textAnchor="end">1,49</text>

          <rect className="hs-hl h2" x="24" y="124" width="172" height="20" rx="4" />
          <text x="32" y="138">Auriculares BT</text>
          <text x="188" y="138" textAnchor="end">89,90</text>

          <text x="32" y="162">Café molido 250 g</text>
          <text x="188" y="162" textAnchor="end">3,45</text>
          <text x="32" y="186">Aceite oliva 1 L</text>
          <text x="188" y="186" textAnchor="end">9,25</text>

          <line x1="30" y1="204" x2="190" y2="204" className="hs-dash" />
          <rect className="hs-hl h3" x="24" y="214" width="172" height="24" rx="4" />
          <text x="32" y="231" className="hs-total">
            TOTAL
          </text>
          <text x="188" y="231" textAnchor="end" className="hs-total">
            113,53
          </text>
          <text x="32" y="256" className="hs-sub">
            Los productos suman 110,03
          </text>
          <line x1="30" y1="272" x2="190" y2="272" className="hs-dash" />
          <text x="110" y="290" textAnchor="middle" className="hs-sub">
            Gracias por su visita
          </text>
        </g>
        <g className="hs-beam">
          <rect x="8" y="-26" width="204" height="28" fill="url(#hs-beam)" />
          <rect x="8" y="0" width="204" height="2.5" rx="1.2" fill="#3CC7B1" />
        </g>
      </svg>

      <div className="hs-chip c1">
        <span className="ic warn">
          <TrendUpIcon />
        </span>
        <span>
          <b>Leche +25 % este año</b>
          <small>A 0,85 € en FrescoMarket</small>
        </span>
      </div>
      <div className="hs-chip c2">
        <span className="ic">
          <ShieldIcon />
        </span>
        <span>
          <b>Garantía hasta 2029</b>
          <small>Devolución: 30 días</small>
        </span>
      </div>
      <div className="hs-chip c3">
        <span className="ic mark">
          <MailIcon />
        </span>
        <span>
          <b>Te cobraron 3,50 € de más</b>
          <small>Reclamación lista para enviar</small>
        </span>
      </div>

      <div className="hs-goal">
        <svg viewBox="0 0 64 64" className="hs-ring">
          <circle cx="32" cy="32" r="26" className="track" />
          <circle cx="32" cy="32" r="26" className="fill" pathLength={100} />
        </svg>
        <span className="hs-coin">€</span>
        <span className="hs-goal-text">
          <b>{saved}</b>
          <small>ahorrados con Nuvora</small>
        </span>
      </div>
    </div>
  );
}
