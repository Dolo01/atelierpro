import { Check } from 'lucide-react';
import { BODIES, type Fiche, type Genre } from '../lib/measures';

/**
 * Avatar homme ou femme avec les lignes de mesure.
 * Touchez un point (ou une étiquette) pour saisir la mesure ; vert = déjà mesuré.
 */
export function BodyMap({ genre, values, sel, onPick, readOnly }: {
  genre: Genre; values: Record<string, string | number | undefined>; sel?: string | null; onPick?: (k: string) => void; readOnly?: boolean;
}) {
  const b = BODIES[genre];
  const has = (k: string) => values[k] != null && String(values[k]).trim() !== '';
  const ok = '#16A34A', cur = '#F59E0B';
  return (
    <div className="flex gap-3">
      <div className="relative w-[52%] shrink-0 overflow-hidden rounded-3xl bg-[#F3F2F8] shadow-[inset_0_-10px_30px_-18px_rgba(15,23,42,0.35)]" style={{ aspectRatio: `${b.w} / ${b.h}` }}>
        <img src={b.img} alt={genre === 'H' ? 'Avatar homme' : 'Avatar femme'} className="absolute inset-0 h-full w-full select-none object-cover" draggable={false} />
        <svg viewBox={`0 0 ${b.w} ${b.h}`} className="absolute inset-0 h-full w-full">
          {b.defs.map((d) => {
            const done = has(d.k), on = sel === d.k;
            const col = on ? cur : done ? ok : b.accent;
            if (!d.line || (d.baked && !done && !on)) return null;
            const pts = [];
            for (let i = 0; i < d.line.length; i += 2) pts.push(`${d.line[i]},${d.line[i + 1]}`);
            return (
              <g key={'l' + d.k} opacity={done || on ? 1 : 0.85}>
                <polyline points={pts.join(' ')} fill="none" stroke={col} strokeWidth={16} strokeOpacity={0.22} strokeLinecap="round" strokeLinejoin="round" />
                <polyline points={pts.join(' ')} fill="none" stroke={col} strokeWidth={on ? 7 : 6} strokeDasharray="14 9" strokeLinecap="round" className={on ? 'bm-march' : ''} />
              </g>
            );
          })}
          {b.defs.map((d) => {
            const done = has(d.k), on = sel === d.k;
            const col = on ? cur : done ? ok : b.accent;
            return (
              <g key={d.k} role={readOnly ? undefined : 'button'} tabIndex={readOnly ? -1 : 0} aria-label={d.l} onClick={() => !readOnly && onPick?.(d.k)}
                onKeyDown={(e) => { if (!readOnly && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onPick?.(d.k); } }}
                className={readOnly ? '' : 'cursor-pointer outline-none'}>
                <circle cx={d.x} cy={d.y} r={30} fill="transparent" />
                {!done && !readOnly && <circle cx={d.x} cy={d.y} r={on ? 22 : 16} fill="none" stroke={col} strokeWidth={3} className="bm-ping" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />}
                <circle cx={d.x} cy={d.y} r={on ? 24 : 20} fill={col} opacity={0.22} />
                <circle cx={d.x} cy={d.y} r={on ? 15 : 12} fill={done || on ? col : '#fff'} stroke={col} strokeWidth={5} />
                {done && <path d={`M${d.x - 6} ${d.y} l4 5 l8 -10`} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {b.defs.map((d) => {
          const done = has(d.k), on = sel === d.k;
          return (
            <button key={d.k} type="button" disabled={readOnly && !done} onClick={() => !readOnly && onPick?.(d.k)}
              className={`press flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-[13px] leading-tight transition ${on ? 'border-amber-300 bg-amber-50 shadow-[0_6px_14px_-8px_rgba(245,158,11,0.8)]' : done ? 'border-green-200 bg-green-50' : 'border-line bg-white'} ${readOnly && !done ? 'opacity-45' : ''}`}>
              <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-white ${done ? 'bg-green-600' : on ? 'bg-amber-500' : ''}`} style={!done && !on ? { background: b.accent } : undefined}>
                {done ? <Check className="h-3 w-3" strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-white" />}
              </span>
              <span className="min-w-0 flex-1 font-semibold">{d.l}</span>
              {done && <span className="shrink-0 font-extrabold tabular-nums">{values[d.k]}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Tuiles des mesures d'une fiche (valeurs + écart avec la prise précédente). */
export function FicheTiles({ f, prev }: { f: Fiche; prev?: Fiche }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {f.items.map((it) => {
        const p = prev?.items.find((x) => x.k === it.k);
        const d = p ? Math.round((it.v - p.v) * 10) / 10 : 0;
        return (
          <div key={it.k} className="rounded-xl border border-[#CCFBF1] bg-[#F0FDFA] p-3">
            <div className="text-xs text-muted">{it.l}</div>
            <div className="text-lg font-extrabold tabular-nums">{it.v} <span className="text-xs font-medium text-muted">cm</span></div>
            {d !== 0 && <div className={`text-xs font-bold ${d > 0 ? 'text-amber-700' : 'text-brand-700'}`}>{d > 0 ? '+' : ''}{d} cm</div>}
          </div>
        );
      })}
    </div>
  );
}

