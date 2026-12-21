import { categoryColor, initials } from "@/lib/ui";

export function Avatar({ name, category, size = 36, color }: { name: string | null | undefined; category?: string | null; size?: number; color?: string }) {
  return (
    <span className="avatar" style={{ background: color ?? categoryColor(category ?? "Otros"), width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

export function CategoryTag({ category }: { category: string }) {
  return (
    <span className="cat">
      <i style={{ background: categoryColor(category) }} />
      {category}
    </span>
  );
}

/** Ilustración de una factura escaneándose, como en el pitch. */
export function ScanArt({ className }: { className?: string }) {
  // El mismo ticket que la animación de Inicio, en pequeño.
  return (
    <svg className={className} viewBox="0 0 260 300" aria-hidden="true">
      <g transform="rotate(-3 130 150)">
        <path d="M56 22a8 8 0 0 1 8-8h132a8 8 0 0 1 8 8v246l-9.25 7-9.25-7-9.25 7-9.25-7-9.25 7-9.25-7-9.25 7-9.25-7-9.25 7-9.25-7-9.25 7-9.25-7-9.25 7-9.25-7-9.25 7-9.25-7Z" fill="#FFFFFF" />
        <rect x="100" y="34" width="60" height="8" rx="4" fill="#24322F" />
        <rect x="110" y="48" width="40" height="5" rx="2.5" fill="#C9D3D0" />
        <line x1="72" y1="66" x2="188" y2="66" stroke="#C9D3D0" strokeDasharray="3 3" />
        {[84, 106, 128, 150, 172].map((y, i) => (
          <g key={y}>
            <rect x="74" y={y} width={[70, 52, 78, 60, 66][i]} height="6" rx="3" fill="#C9D3D0" />
            <rect x="160" y={y} width="26" height="6" rx="3" fill="#C9D3D0" />
          </g>
        ))}
        <line x1="72" y1="194" x2="188" y2="194" stroke="#C9D3D0" strokeDasharray="3 3" />
        <rect className="hl" x="68" y="204" width="124" height="22" rx="5" />
        <rect x="74" y="212" width="36" height="7" rx="3.5" fill="#24322F" />
        <rect x="150" y="212" width="36" height="7" rx="3.5" fill="#24322F" />
        <rect className="hl d2" x="68" y="100" width="124" height="18" rx="4" />
        <rect x="108" y="244" width="44" height="5" rx="2.5" fill="#C9D3D0" />
        <g className="scan-g">
          <rect x="46" y="14" width="168" height="26" fill="#3CC7B1" opacity="0.16" />
          <rect x="46" y="38" width="168" height="2.5" rx="1.2" fill="#3CC7B1" />
        </g>
      </g>
    </svg>
  );
}

/** Color de un comercio: el de su categoría. */
export function companyColor(c: { defaultCategory: string | null }): string {
  return categoryColor(c.defaultCategory ?? "Otros");
}
