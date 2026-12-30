import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FileText, CalendarDays, Scissors, CheckCheck, Wallet, Clock, UserPlus, type LucideIcon } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { must, useAuth, useLoad } from '../../lib/auth';
import { dateFr, daysLeft, money, STEPS } from '../../lib/format';
import { accessOf, paidOf, type Appointment, type Client, type Order, type OrderPayment } from '../../lib/types';
import { TONES, STEP_TONES, tile3d, type Tone } from '../../lib/tones';
import { Avatar, CountUp, Empty, Loading, Section, Stat, Tilt } from '../../components/ui';

/** Étiquette colorée de l'étape de fabrication. */
export function stepPill(step: number) {
  const t = TONES[STEP_TONES[Math.min(step, 5)]];
  const label = step >= 5 ? 'Livré' : step === 4 ? 'Prêt' : STEPS[step];
  return <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ background: t.bg, color: t.text }}>{label}</span>;
}

/** Barre d'avancement colorée selon l'étape. */
export function StepBar({ step }: { step: number }) {
  const t = TONES[STEP_TONES[Math.min(step, 5)]];
  return <div className="h-2 w-full rounded-full bg-slate-100 shadow-[inset_0_1px_2px_rgba(15,23,42,0.12)]"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.min(100, ((step + 1) / 5) * 100)}%`, background: `linear-gradient(180deg, ${t.light}, ${t.fg})`, boxShadow: 'inset 0 1px 0 rgba(255,255,255,.45)' }} /></div>;
}

export function SubscriptionBanner() {
  const { workshop } = useAuth();
  const nav = useNavigate();
  if (!workshop) return null;
  const a = accessOf(workshop);
  if (a === 'active') return null;
  if (a === 'trial') {
    const d = daysLeft(workshop.trial_ends_at);
    const pct = Math.max(0, Math.min(100, (d / 30) * 100));
    return (
      <Tilt className="flex items-center gap-4 rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-[#1E3A8A] p-4 text-white"
        style={{ boxShadow: 'inset 0 2px 0 rgba(255,255,255,.3), inset 0 -6px 0 rgba(0,0,0,.2), 0 26px 30px -18px rgba(30,58,138,.75)' }}>
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(#F7D774 0 ${pct}%, rgba(255,255,255,0.22) ${pct}% 100%)` }}>
          <div className="grid h-11 w-11 place-items-center rounded-full bg-brand-600 text-base font-extrabold tabular-nums">{d}</div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-white">Essai gratuit</div>
          <div className="text-sm font-bold">{d} jour{d > 1 ? 's' : ''} restant{d > 1 ? 's' : ''}</div>
        </div>
        <button onClick={() => nav('/plus/abonnement')} className="press relative h-10 shrink-0 rounded-xl bg-white px-4 text-sm font-extrabold text-brand-700 shadow-[inset_0_-3px_0_#DBEAFE,0_8px_14px_-8px_rgba(0,0,0,0.5)] hover:bg-brand-50">Forfaits</button>
      </Tilt>
    );
  }
  return (
    <button onClick={() => nav('/plus/abonnement')} className="press w-full rounded-3xl bg-amber-100 p-4 text-left text-amber-900 shadow-[inset_0_-4px_0_#FDE68A,0_16px_24px_-18px_rgba(146,64,14,0.6)]">
      <div className="font-bold">Votre accès est expiré</div>
      <div className="text-sm">Vous pouvez consulter vos données, mais plus en ajouter. Choisissez un forfait pour continuer ›</div>
    </button>
  );
}

function QuickAction({ icon: I, label, tone, onClick }: { icon: LucideIcon; label: string; tone: Tone; onClick: () => void }) {
  return (
    <button onClick={onClick} className="press flex flex-col items-center gap-1.5 rounded-2xl py-1 text-xs font-bold text-ink">
      <span className="icon3d grid h-12 w-12 place-items-center rounded-2xl" style={tile3d(tone)}><I className="h-[22px] w-[22px]" strokeWidth={2.1} /></span>
      {label}
    </button>
  );
}

const RDV_TONES: Tone[] = ['orange', 'teal', 'pink', 'indigo'];

export default function TailorHome() {
  const { workshop, profile } = useAuth();
  const nav = useNavigate();
  const [day, setDay] = useState<number | null>(null);
  const { data, loading } = useLoad(async () => {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const end = new Date(start); end.setDate(end.getDate() + 1);
    const [orders, pays, clients, rdv] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('order_payments').select('*'),
      supabase.from('clients').select('id, full_name'),
      supabase.from('appointments').select('*').gte('starts_at', start.toISOString()).lt('starts_at', end.toISOString()).order('starts_at')
    ]);
    return { orders: must(orders) as Order[], pays: must(pays) as OrderPayment[], clients: must(clients) as Pick<Client, 'id' | 'full_name'>[], rdv: must(rdv) as Appointment[] };
  }, [workshop?.id]);

  if (loading || !data) return <Loading />;
  const name = (id: string | null) => data.clients.find((c) => c.id === id)?.full_name ?? '—';
  const open = data.orders.filter((o) => o.step < 5);
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const month = data.pays.filter((p) => new Date(p.paid_at) >= monthStart).reduce((s, p) => s + p.amount, 0);
  const due = data.orders.reduce((s, o) => s + Math.max(0, o.price - paidOf(data.pays, o.id)), 0);

  // Encaissements des 7 derniers jours
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i));
    const next = new Date(d); next.setDate(d.getDate() + 1);
    const v = data.pays.filter((p) => { const t = new Date(p.paid_at); return t >= d && t < next; }).reduce((s, p) => s + p.amount, 0);
    return { label: dateFr(d, { weekday: 'short' }).replace('.', ''), v, today: i === 6 };
  });
  const week = days.reduce((s, d) => s + d.v, 0);
  const max = Math.max(1, ...days.map((d) => d.v));

  return (
    <div className="rise flex flex-col gap-5">
      <div>
        <div className="text-sm text-muted first-letter:uppercase">{dateFr(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}</div>
        <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">Bonjour {profile?.full_name?.split(' ')[0] || ''}</h1>
        <div className="text-sm text-muted">{workshop?.name}</div>
      </div>
      <SubscriptionBanner />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat icon={Scissors} iconTone="blue" label="En fabrication" value={<CountUp value={data.orders.filter((o) => o.step < 4).length} />} />
        <Stat icon={CheckCheck} iconTone="green" label="Prêtes à retirer" value={<CountUp value={data.orders.filter((o) => o.step === 4).length} />} />
        <Stat icon={Wallet} iconTone="violet" label="Encaissé ce mois" value={<CountUp value={month} format={money} />} />
        <Stat icon={Clock} iconTone="orange" label="Reste à encaisser" value={<CountUp value={due} format={money} />} />
      </div>

      <div className="card3d grid grid-cols-4 gap-2 rounded-3xl px-2 py-3 md:max-w-xl">
        <QuickAction icon={FileText} label="Devis" tone="violet" onClick={() => nav('/devis/nouveau')} />
        <QuickAction icon={Plus} label="Commande" tone="blue" onClick={() => nav('/commandes/nouvelle')} />
        <QuickAction icon={UserPlus} label="Client" tone="green" onClick={() => nav('/clients/nouveau')} />
        <QuickAction icon={CalendarDays} label="Rendez-vous" tone="orange" onClick={() => nav('/agenda')} />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="card3d rounded-3xl p-4">
          <div className="flex items-baseline justify-between gap-2"><h2 className="text-base font-bold">Encaissements des 7 derniers jours</h2></div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums text-brand-700">{day === null ? <CountUp value={week} format={money} /> : <><span className="capitalize">{days[day].label}</span> · {money(days[day].v)}</>}</div>
          <div className="mt-4 flex h-28 items-end gap-3 pr-1.5">
            {days.map((d, i) => {
              const sel = day === null ? d.today : day === i;
              return (
                <button key={i} type="button" onClick={() => setDay(day === i ? null : i)} aria-label={`${d.label} : ${money(d.v)}`} aria-pressed={day === i}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className={`${d.v ? 'bar3d ' : ''}block w-full rounded-t-md rounded-b-[3px]`}
                    style={{ height: `${d.v ? Math.max(8, (d.v / max) * 85) : 4}%`, background: sel ? TONES.blue.fg : d.v ? '#93C5FD' : '#E2E8F0', animationDelay: `${0.15 + i * 0.06}s` }} />
                  <span className={`text-[11px] capitalize ${sel ? 'font-extrabold text-ink' : 'font-semibold text-muted'}`}>{d.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <Section title="Rendez-vous du jour" action={<button className="text-sm font-semibold text-brand-700" onClick={() => nav('/agenda')}>Agenda</button>}>
          {data.rdv.length ? (
            <div className="card3d divide-y divide-line overflow-hidden rounded-3xl">
              {data.rdv.map((r, i) => { const t = TONES[RDV_TONES[i % RDV_TONES.length]]; return (
                <div key={r.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="grid h-11 w-14 shrink-0 place-items-center rounded-xl text-sm font-extrabold tabular-nums" style={{ background: t.bg, color: t.text, boxShadow: `inset 0 -3px 0 rgba(0,0,0,.07)` }}>{new Date(r.starts_at).toTimeString().slice(0, 5)}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{name(r.client_id)}</span><span className="block truncate text-xs text-muted">{r.purpose}</span></span>
                </div>
              ); })}
            </div>
          ) : <Empty><CalendarDays className="mx-auto mb-1 h-5 w-5" />Aucun rendez-vous aujourd'hui.</Empty>}
        </Section>
      </div>

      <Section title="Commandes en cours" action={<button className="text-sm font-semibold text-brand-700" onClick={() => nav('/commandes')}>Tout voir</button>}>
        {open.length ? (
          <div className="card3d rise divide-y divide-line overflow-hidden rounded-3xl">
            {open.slice(0, 6).map((o) => (
              <button key={o.id} onClick={() => nav(`/commandes/${o.id}`)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-canvas">
                <Avatar name={name(o.client_id)} />
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="flex items-center justify-between gap-2"><span className="truncate font-semibold">{name(o.client_id)}</span>{stepPill(o.step)}</span>
                  <span className="truncate text-xs text-muted">{o.number} · {o.title}{o.due_date ? ` · ${dateFr(o.due_date, { day: 'numeric', month: 'short' })}` : ''}</span>
                  <StepBar step={o.step} />
                </span>
              </button>
            ))}
          </div>
        ) : <Empty>Aucune commande en cours. Créez un devis ou une commande pour commencer.</Empty>}
      </Section>
    </div>
  );
}
