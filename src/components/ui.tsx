import { createContext, useCallback, useContext, useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, X, MessageCircle, Info, AlertTriangle, CheckCircle2, ChevronRight, type LucideIcon } from 'lucide-react';
import { TONES, avatarTone, tile3d, type Tone } from '../lib/tones';
import { initials } from '../lib/format';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export function Button({ variant = 'primary', size = 'md', loading, className, children, ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'soft' | 'danger' | 'dark' | 'whatsapp'; size?: 'sm' | 'md'; loading?: boolean }) {
  const v = {
    primary: 'bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.3),inset_0_-4px_0_rgba(0,0,0,0.2),0_12px_18px_-10px_rgba(29,78,216,0.85)] hover:to-brand-700',
    ghost: 'bg-white text-ink border border-line shadow-[inset_0_-3px_0_#E2E8F0,0_8px_14px_-12px_rgba(15,23,42,0.5)] hover:bg-canvas',
    soft: 'bg-brand-100 text-brand-700 shadow-[inset_0_-3px_0_#BFDBFE] hover:bg-brand-200',
    danger: 'bg-white text-red-700 border-[1.5px] border-red-200 shadow-[inset_0_-3px_0_#FECACA] hover:bg-red-50',
    dark: 'bg-ink text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.15),inset_0_-4px_0_rgba(0,0,0,0.4)] hover:bg-black',
    whatsapp: 'bg-gradient-to-b from-[#15803D] to-[#166534] text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.3),inset_0_-4px_0_rgba(0,0,0,0.25),0_12px_18px_-10px_rgba(22,101,52,0.8)] hover:brightness-110'
  }[variant];
  const s = size === 'sm' ? 'px-3 py-2 text-sm rounded-xl' : 'px-4 py-3 rounded-2xl';
  return (
    <button {...p} disabled={p.disabled || loading}
      className={cx('press inline-flex items-center justify-center gap-2 font-bold disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2', v, s, className)}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}{children}
    </button>
  );
}

export function Card({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  const C = onClick ? 'button' : 'div';
  return <C onClick={onClick} className={cx('card3d block w-full text-left rounded-3xl p-4', onClick && 'press hover:border-brand-200', className)}>{children}</C>;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="flex flex-col gap-1.5"><span className="text-sm font-semibold text-muted">{label}</span>{children}{hint && <span className="text-xs text-muted">{hint}</span>}</label>;
}
const inputCls = 'w-full min-w-0 rounded-xl border border-line bg-white px-3.5 py-3 text-ink placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100';
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(inputCls, p.className)} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(inputCls, p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(inputCls, p.className)} />;

export function Pill({ tone = 'grey', children }: { tone?: 'blue' | 'ok' | 'warn' | 'danger' | 'grey'; children: ReactNode }) {
  const t = { blue: 'bg-brand-100 text-brand-700', ok: 'bg-green-100 text-green-700', warn: 'bg-amber-100 text-amber-800', danger: 'bg-red-100 text-red-700', grey: 'bg-slate-100 text-slate-600' }[tone];
  return <span className={cx('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', t)}>{children}</span>;
}

/** Initiales sur une bille colorée en relief (couleur stable d'après le nom). */
export function Avatar({ name }: { name: string; tone?: number }) {
  const t = TONES[avatarTone(name)];
  return <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-sm font-extrabold"
    style={{ background: `radial-gradient(circle at 35% 30%, #FFFFFF, ${t.bg} 45%, ${t.light})`, color: t.text, boxShadow: `0 8px 12px -7px ${t.fg}, inset 0 -2px 0 rgba(0,0,0,.06)` }}>{initials(name)}</span>;
}

/** Icône sur une pastille en relief (style 3D) ; `flat` garde la pastille claire sans relief. */
export function IconTile({ icon: I, tone, size = 40, flat }: { icon: LucideIcon; tone: Tone; size?: number; solid?: boolean; flat?: boolean }) {
  const t = TONES[tone];
  return (
    <span className="icon3d grid shrink-0 place-items-center"
      style={{ width: size, height: size, borderRadius: size * 0.32, ...(flat ? { background: t.bg, color: t.fg, boxShadow: `inset 0 -3px 0 ${t.bg}` } : tile3d(tone)) }}>
      <I style={{ width: size * 0.52, height: size * 0.52 }} strokeWidth={2.1} />
    </span>
  );
}

export function TopBar({ title, back, right, sub, icon, tone = 'blue' }: { title: string; back?: boolean | string; right?: ReactNode; sub?: string; icon?: LucideIcon; tone?: Tone }) {
  const nav = useNavigate();
  return (
    <div className="flex items-center gap-3 py-1">
      {back && <button type="button" aria-label="Retour" onClick={() => (typeof back === 'string' ? nav(back) : nav(-1))} className="press grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-line bg-white shadow-[inset_0_-3px_0_#E2E8F0,0_10px_14px_-12px_rgba(15,23,42,0.6)] hover:bg-canvas"><ArrowLeft className="h-5 w-5" /></button>}
      {icon && <IconTile icon={icon} tone={tone} size={44} />}
      <div className="min-w-0 flex-1">
        {sub && <div className="text-xs font-semibold text-muted">{sub}</div>}
        <h1 className="truncate text-xl font-extrabold tracking-tight md:text-2xl">{title}</h1>
      </div>
      {right}
    </div>
  );
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return <section className="flex flex-col gap-2.5"><div className="flex items-baseline justify-between"><h2 className="text-base font-bold">{title}</h2>{action}</div>{children}</section>;
}

export function List({ children }: { children: ReactNode }) {
  return <div className="card3d divide-y divide-line overflow-hidden rounded-3xl">{children}</div>;
}
export function Row({ left, title, subtitle, right, onClick }: { left?: ReactNode; title: ReactNode; subtitle?: ReactNode; right?: ReactNode; onClick?: () => void }) {
  const C = onClick ? 'button' : 'div';
  return (
    <C onClick={onClick} className={cx('flex w-full items-center gap-3 px-4 py-3 text-left', onClick && 'hover:bg-canvas')}>
      {left}
      <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{title}</span>{subtitle && <span className="block truncate text-xs text-muted">{subtitle}</span>}</span>
      {right}
      {onClick && !right && <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />}
    </C>
  );
}

export function KV({ k, v, strong }: { k: ReactNode; v: ReactNode; strong?: boolean }) {
  return <div className={cx('flex justify-between gap-3 border-b border-dashed border-line py-2.5 text-sm last:border-0', strong && 'font-bold')}><span className={strong ? '' : 'text-muted'}>{k}</span><span className="text-right tabular-nums">{v}</span></div>;
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'danger' | 'ok'; children: ReactNode }) {
  const t = { info: 'bg-brand-50 text-brand-700', warn: 'bg-amber-50 text-amber-900', danger: 'bg-red-50 text-red-700', ok: 'bg-green-50 text-green-800' }[tone];
  const I = { info: Info, warn: AlertTriangle, danger: AlertTriangle, ok: CheckCircle2 }[tone];
  return <div className={cx('flex gap-2.5 rounded-2xl p-3 text-sm shadow-[inset_0_-2px_0_rgba(0,0,0,0.04)]', t)}><I className="mt-0.5 h-4 w-4 shrink-0" /><div>{children}</div></div>;
}

export function Empty({ children, icon, tone = 'slate' }: { children: ReactNode; icon?: LucideIcon; tone?: Tone }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-line bg-white px-4 py-8 text-center text-sm text-muted">
      {icon && <IconTile icon={icon} tone={tone} size={48} />}
      <div>{children}</div>
    </div>
  );
}

export function Loading() {
  // Si le chargement traîne (réseau coupé, erreur), on propose de réessayer au lieu d'un sablier sans fin.
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), 12000); return () => clearTimeout(t); }, []);
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-brand-600">
      <Loader2 className="h-7 w-7 animate-spin" />
      {slow && <div className="text-center text-sm text-muted">La connexion semble lente.<br /><button className="mt-2 font-bold text-brand-700" onClick={() => window.location.reload()}>Réessayer</button></div>}
    </div>
  );
}

export function Stat({ label, value, sub, tone, icon, iconTone = 'blue' }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'blue'; icon?: LucideIcon; iconTone?: Tone }) {
  return (
    <div className={cx('press flex flex-col gap-2.5 rounded-3xl p-4', tone === 'blue' ? 'bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.3),inset_0_-5px_0_rgba(0,0,0,0.2),0_20px_26px_-18px_rgba(30,58,138,0.8)]' : 'card3d')}>
      {icon && <IconTile icon={icon} tone={iconTone} />}
      <div className="flex flex-col gap-0.5">
        <span className="text-xl font-extrabold tabular-nums md:text-2xl">{value}</span>
        <span className={cx('text-xs font-semibold', tone === 'blue' ? 'text-white/80' : 'text-muted')}>{label}</span>
        {sub && <span className={cx('text-xs', tone === 'blue' ? 'text-white/80' : 'text-muted')}>{sub}</span>}
      </div>
    </div>
  );
}

export function Chips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([k, l]) => (
        <button key={k} type="button" onClick={() => onChange(k)} aria-pressed={value === k}
          className={cx('press rounded-full border px-3.5 py-1.5 text-sm font-semibold', value === k ? 'border-brand-600 bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),inset_0_-3px_0_rgba(0,0,0,0.2),0_8px_12px_-8px_rgba(29,78,216,0.9)]' : 'border-line bg-white text-slate-700 shadow-[inset_0_-2px_0_#E2E8F0] hover:bg-canvas')}>{l}</button>
      ))}
    </div>
  );
}

export function Steps({ step, light }: { step: number; light?: boolean }) {
  return <div className="flex gap-1.5">{[0, 1, 2, 3, 4].map((i) => <span key={i} className={cx('h-2.5 flex-1 rounded-full transition-colors duration-500', i <= step ? (light ? 'bg-gradient-to-b from-white to-blue-100 shadow-[0_3px_0_rgba(0,0,0,0.2)]' : 'bg-gradient-to-b from-brand-500 to-brand-600 shadow-[0_3px_0_rgba(30,58,138,0.3)]') : (light ? 'bg-white/25 shadow-[inset_0_2px_2px_rgba(0,0,0,0.25)]' : 'bg-slate-100 shadow-[inset_0_2px_2px_rgba(15,23,42,0.1)]'))} />)}</div>;
}

/** Bloque le défilement de la page derrière une fenêtre ouverte (sinon elle bouge sous le doigt). */
export function useScrollLock(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const b = document.body.style, y = window.scrollY;
    const prev = { position: b.position, top: b.top, width: b.width, overflow: b.overflow };
    b.position = 'fixed'; b.top = `-${y}px`; b.width = '100%'; b.overflow = 'hidden';
    return () => { b.position = prev.position; b.top = prev.top; b.width = prev.width; b.overflow = prev.overflow; window.scrollTo(0, y); };
  }, [on]);
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useScrollLock(open);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center overscroll-contain bg-slate-900/50 md:items-center" onClick={onClose}>
      <div className="rise max-h-[90vh] max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-5 shadow-[0_-20px_40px_-20px_rgba(15,23,42,0.5)] md:rounded-3xl" style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-extrabold">{title}</h3><button type="button" onClick={onClose} aria-label="Fermer" className="grid h-9 w-9 place-items-center rounded-lg hover:bg-canvas"><X className="h-5 w-5" /></button></div>
        <div className="flex flex-col gap-4">{children}</div>
      </div>
    </div>
  );
}

/** Aperçu du message + ouverture de WhatsApp (wa.me). */
export function WhatsAppSheet({ open, onClose, to, phone, text }: { open: boolean; onClose: () => void; to: string; phone: string; text: string }) {
  const url = `https://wa.me/${(phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
  return (
    <Sheet open={open} onClose={onClose} title="Message WhatsApp">
      <div className="text-sm text-muted">À {to} · {phone}</div>
      <div className="rounded-2xl bg-[#ECE5DD] p-3"><div className="ml-auto max-w-[92%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-[#DCF8C6] p-3 text-sm text-ink shadow-sm">{text}</div></div>
      <a href={url} target="_blank" rel="noopener noreferrer" onClick={onClose}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 font-semibold text-white hover:brightness-95"><MessageCircle className="h-5 w-5" />Ouvrir WhatsApp</a>
    </Sheet>
  );
}

// ---------- Toasts ----------
const ToastCtx = createContext<(m: string, tone?: 'ok' | 'err') => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [t, setT] = useState<{ m: string; tone: 'ok' | 'err'; id: number } | null>(null);
  const show = useCallback((m: string, tone: 'ok' | 'err' = 'ok') => {
    const id = Date.now(); setT({ m, tone, id });
    setTimeout(() => setT((c) => (c?.id === id ? null : c)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {t && <div role="status" key={t.id} className={cx('rise fixed inset-x-4 bottom-28 z-[60] mx-auto max-w-md rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-[0_18px_30px_-12px_rgba(15,23,42,0.6)] md:bottom-6', t.tone === 'err' ? 'bg-red-600' : 'bg-ink')}>{t.m}</div>}
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

// ---------- Mouvement (style 3D) ----------
const reduceMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Carte qui s'incline vers le doigt ou la souris, avec un reflet qui suit (repos : légère inclinaison). */
export function Tilt({ children, className, style }: { children: ReactNode; className?: string; style?: React.CSSProperties }) {
  const [p, setP] = useState({ x: 0, y: 0 });
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduceMotion() || e.pointerType !== 'mouse') return; // au doigt (téléphone), la carte reste fixe
    const r = e.currentTarget.getBoundingClientRect();
    setP({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 });
  };
  const reset = () => setP({ x: 0, y: 0 });
  return (
    <div style={{ perspective: 800 }} onPointerMove={move} onPointerLeave={reset} onPointerUp={reset}>
      <div className={cx('relative overflow-hidden', className)}
        style={{ ...style, transform: p.x || p.y ? `rotateX(${-p.y * 8}deg) rotateY(${p.x * 10}deg)` : undefined, transition: 'transform .35s cubic-bezier(.2,.8,.2,1)' }}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0"
          style={{ background: `radial-gradient(circle at ${50 + p.x * 60}% ${30 + p.y * 60}%, rgba(255,255,255,.2), transparent 55%)` }} />
        {children}
      </div>
    </div>
  );
}

/** Nombre qui défile de 0 jusqu'à sa valeur à l'affichage (immédiat si les animations sont réduites). */
export function CountUp({ value, format = (n) => String(Math.round(n)), ms = 1000 }: { value: number; format?: (n: number) => string; ms?: number }) {
  const [n, setN] = useState(() => (reduceMotion() ? value : 0));
  useEffect(() => {
    if (reduceMotion()) { setN(value); return; }
    let raf = 0; const t0 = performance.now(); const from = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setN(from + (value - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return <>{format(n)}</>;
}
