import { useState } from 'react';
import { useScrollLock } from './ui';
import { BODIES, type Fiche, type Genre } from '../lib/measures';

// Les deux avatars et les icônes sont chargés dès l'ouverture de l'écran des mesures (pas au moment d'afficher la fiche)
if (typeof window !== 'undefined') {
  [BODIES.H.img, BODIES.F.img, ...['cou', 'poitrine', 'taille', 'hanches', 'bras', 'pantalon', 'robe', 'autres', 'ruban'].map((n) => `/mesures/${n}.png`)]
    .forEach((src) => { const i = new Image(); i.decoding = 'async'; i.src = src; });
}

/** Icône dessinée (masque) qui prend la couleur du texte. */
export function MIcon({ name, className = 'h-7 w-7' }: { name: string; className?: string }) {
  const url = `url(/mesures/${name}.png)`;
  return <span aria-hidden className={`inline-block shrink-0 bg-current ${className}`} style={{ WebkitMaskImage: url, maskImage: url, WebkitMaskSize: 'contain', maskSize: 'contain', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat', WebkitMaskPosition: 'center', maskPosition: 'center' }} />;
}

/**
 * Avatar homme ou femme avec les lignes de mesure, et les tuiles de mesures de chaque côté.
 * Touchez un point ou une tuile pour saisir la mesure ; vert = déjà mesuré.
 */
export function BodyMap({ genre, values, sel, onPick, readOnly, onOther }: {
  genre: Genre; values: Record<string, string | number | undefined>; sel?: string | null; onPick?: (k: string) => void; readOnly?: boolean; onOther?: () => void;
}) {
  const b = BODIES[genre];
  const [ready, setReady] = useState<Record<string, boolean>>({});
  const has = (k: string) => values[k] != null && String(values[k]).trim() !== '';
  const ok = '#16A34A', cur = '#F59E0B';
  const grad = genre === 'H' ? 'from-[#3B8BFF] to-[#1D5FE0]' : 'from-[#B36BFF] to-[#7C3AED]';
  const tiles = b.defs.map((d) => ({ k: d.k, s: d.s, icon: d.icon }));
  const all = onOther && !readOnly ? [...tiles, { k: '__autres', s: 'Autres', icon: 'autres' }] : tiles;
  const half = Math.ceil(all.length / 2);
  const Tile = ({ t }: { t: { k: string; s: string; icon: string } }) => {
    const other = t.k === '__autres', done = !other && has(t.k), on = sel === t.k;
    return (
      <button type="button" disabled={readOnly && !done} aria-pressed={on} aria-label={other ? 'Autre mesure' : t.s}
        onClick={() => (other ? onOther?.() : !readOnly && onPick?.(t.k))}
        className={`press relative flex min-h-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-center transition
          ${on ? `bg-gradient-to-b ${grad} text-white shadow-[0_10px_18px_-10px_rgba(76,29,149,0.9),inset_0_1px_0_rgba(255,255,255,0.35)]`
            : done ? 'bg-white text-green-700 shadow-[0_6px_14px_-10px_rgba(15,23,42,0.5)] ring-2 ring-green-400'
            : 'bg-white text-slate-800 shadow-[0_6px_14px_-10px_rgba(15,23,42,0.5)]'} ${readOnly && !done ? 'opacity-40' : ''}`}>
        <MIcon name={t.icon} className="h-6 w-6" />
        <span className="text-[10.5px] font-bold leading-tight">{t.s}</span>
        {done && <span className={`rounded-full px-1.5 text-[10.5px] font-extrabold tabular-nums ${on ? 'bg-white/25' : 'bg-green-600 text-white'}`}>{values[t.k]}</span>}
      </button>
    );
  };
  return (
    <div className="flex items-stretch gap-1.5 rounded-3xl bg-gradient-to-b from-[#F6F5FB] to-[#ECEAF6] p-1.5">
      <div className="flex w-[21%] flex-col gap-1.5">{all.slice(0, half).map((t) => <Tile key={t.k} t={t} />)}</div>
      <div className="relative flex-1 self-center" style={{ aspectRatio: `${b.w} / ${b.h}` }}>
        {/* ombre au sol, qui respire avec l'avatar */}
        <div aria-hidden className="bm-shadow absolute -bottom-[1.2%] left-[8%] right-[8%] h-[3.2%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(30,20,60,0.45),rgba(30,20,60,0))]" />
        <div className={`absolute inset-0 ${readOnly ? '' : 'bm-breathe'}`}>
          {!ready[b.img] && <div className="absolute inset-[6%] animate-pulse rounded-[40%] bg-[#DCD8EE]" />}
          <img src={b.img} alt={genre === 'H' ? 'Avatar homme' : 'Avatar femme'} fetchPriority="high" decoding="async" ref={(el) => { if (el?.complete && el.naturalWidth && !ready[b.img]) setReady((r) => ({ ...r, [b.img]: true })); }} onLoad={() => setReady((r) => ({ ...r, [b.img]: true }))}
            className={`absolute inset-0 h-full w-full select-none object-contain transition-opacity duration-300 ${ready[b.img] ? 'opacity-100' : 'opacity-0'}`} draggable={false} />
          <svg viewBox={`0 0 ${b.w} ${b.h}`} className="absolute inset-0 h-full w-full overflow-visible">
            {b.defs.map((d) => {
              const done = has(d.k), on = sel === d.k;
              if (readOnly && !done) return null;
              const col = on ? cur : done ? ok : b.accent;
              const pts = [];
              for (let i = 0; i < d.line.length; i += 2) pts.push(`${d.line[i]},${d.line[i + 1]}`);
              return (
                <g key={'l' + d.k} opacity={on || done ? 1 : 0.7}>
                  <polyline points={pts.join(' ')} fill="none" stroke={col} strokeWidth={on ? 30 : 20} strokeOpacity={on ? 0.35 : 0.18} strokeLinecap="round" strokeLinejoin="round" className={on ? 'bm-glow' : ''} />
                  <polyline points={pts.join(' ')} fill="none" stroke={on ? '#fff' : col} strokeWidth={on ? 9 : 7} strokeDasharray="18 12" strokeLinecap="round" strokeLinejoin="round" className={on ? 'bm-march' : ''} />
                  {on && <polyline points={pts.join(' ')} fill="none" stroke={col} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />}
                </g>
              );
            })}
            {b.defs.map((d) => {
              const done = has(d.k), on = sel === d.k;
              if (readOnly && !done) return null;
              const col = on ? cur : done ? ok : b.accent;
              return (
                <g key={d.k} role={readOnly ? undefined : 'button'} tabIndex={readOnly ? -1 : 0} aria-label={d.l} onClick={() => !readOnly && onPick?.(d.k)}
                  onKeyDown={(e) => { if (!readOnly && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onPick?.(d.k); } }}
                  className={readOnly ? '' : 'cursor-pointer outline-none'}>
                  <circle cx={d.x} cy={d.y} r={48} fill="transparent" />
                  {!done && !readOnly && <circle cx={d.x} cy={d.y} r={on ? 26 : 20} fill="none" stroke={col} strokeWidth={4} className="bm-ping" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />}
                  <circle cx={d.x} cy={d.y} r={on ? 30 : 24} fill={col} opacity={0.25} />
                  <circle cx={d.x} cy={d.y} r={on ? 18 : 14} fill={done || on ? col : '#fff'} stroke={col} strokeWidth={6} />
                  {done && <path d={`M${d.x - 8} ${d.y} l5 6 l10 -12`} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
                </g>
              );
            })}
          </svg>
        </div>
      </div>
      <div className="flex w-[21%] flex-col gap-1.5">{all.slice(half).map((t) => <Tile key={t.k} t={t} />)}</div>
    </div>
  );
}

/** Fenêtre « Enregistrer une mesure » (comme sur la maquette) : en-tête coloré, valeur en cm, bouton vert. */
export function MeasurePopup({ genre, label, value, onChange, onSave, onClose, onClear }: {
  genre: Genre; label: string; value: string; onChange: (v: string) => void; onSave: () => void; onClose: () => void; onClear?: () => void;
}) {
  const grad = genre === 'H' ? 'from-[#3B8BFF] to-[#1D5FE0]' : 'from-[#9B5CFF] to-[#6D28D9]';
  useScrollLock(true);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/45 p-6" onClick={onClose}>
      <form role="dialog" aria-label="Enregistrer une mesure" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); onSave(); }}
        className="pop w-full max-w-[290px] overflow-hidden rounded-[28px] bg-white shadow-[0_30px_60px_-20px_rgba(76,29,149,0.6)]">
        <div className={`relative flex flex-col items-center gap-1.5 bg-gradient-to-b ${grad} px-4 pb-4 pt-5 text-white`}>
          <button type="button" aria-label="Fermer" onClick={onClose} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/15 text-lg leading-none">×</button>
          <MIcon name="ruban" className="h-11 w-14" />
          <div className="text-[15px] font-bold">Enregistrer une mesure</div>
        </div>
        <div className="flex flex-col items-center gap-4 px-5 pb-5 pt-4">
          <div className="text-center text-[17px] font-bold">{label}</div>
          <label className="flex w-full items-center justify-center gap-1 rounded-full border-2 border-slate-200 bg-white px-4 py-2 shadow-[inset_0_2px_6px_rgba(15,23,42,0.08)] focus-within:border-violet-400">
            <input autoFocus inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} en centimètres`} placeholder="0"
              className="w-24 bg-transparent text-right text-3xl font-extrabold tabular-nums outline-none" />
            <span className="text-2xl font-extrabold text-slate-700">cm</span>
          </label>
          <button type="submit" className="press flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#2FD35C] to-[#16A34A] py-3 text-[17px] font-bold text-white shadow-[inset_0_-3px_0_rgba(0,0,0,0.18),0_10px_18px_-10px_rgba(22,163,74,0.9)]">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>Enregistrer
          </button>
          {onClear && <button type="button" onClick={onClear} className="text-sm font-semibold text-red-600">Effacer cette mesure</button>}
        </div>
      </form>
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

