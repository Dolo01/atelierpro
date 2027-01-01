import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Camera, Check, Ruler, Shirt, Sparkles, PackageCheck, Handshake, type LucideIcon, MessageCircle, Plus, Trash2, Pencil, Undo2, ReceiptText, FileText, Scissors, ShoppingBag } from 'lucide-react';
import { supabase, errMsg } from '../../lib/supabase';
import { must, useAuth, useLoad } from '../../lib/auth';
import { appUrl, dateFr, money, STEPS } from '../../lib/format';
import { TONES, STEP_TONES, tile3d } from '../../lib/tones';
import { paidOf, type Client, type Measurement, type Order, type OrderPayment, type Quote } from '../../lib/types';
import { genreLabel, groupFiches } from '../../lib/measures';
import { extrasReady, uploadPhoto, type PhotoKind } from '../../lib/photos';
import { OrderFiche, OrderPhotos } from '../../components/OrderExtras';
import { Avatar, Button, Card, Chips, Empty, Field, Input, KV, List, Loading, Notice, Pill, Row, Section, Select, Sheet, Steps, Tilt, TopBar, WhatsAppSheet, useToast } from '../../components/ui';
import { stepPill } from './Home';
import { orderReceipt, ReceiptSheet } from '../../components/ReceiptSheet';
import { useCanManage, useCanWrite, useTeam } from './Clients';

export function quotePill(s: Quote['status']) {
  return s === 'accepted' ? <Pill tone="ok">Accepté</Pill> : s === 'refused' ? <Pill tone="danger">Refusé</Pill> : s === 'draft' ? <Pill>Brouillon</Pill> : <Pill tone="warn">En attente</Pill>;
}

/** Fenêtre de confirmation avant une suppression. */
function ConfirmSheet({ open, onClose, title, text, onConfirm, busy }: { open: boolean; onClose: () => void; title: string; text: string; onConfirm: () => void; busy?: boolean }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">{text}</p>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Annuler</Button>
          <Button type="button" variant="danger" loading={busy} onClick={onConfirm}><Trash2 className="h-4 w-4" />Supprimer</Button>
        </div>
      </div>
    </Sheet>
  );
}

const STEP_ICONS: LucideIcon[] = [Ruler, Scissors, Shirt, Sparkles, PackageCheck, Handshake];

/** Suivi de fabrication : chaque étape a son icône et sa couleur. */
const cx3 = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

export function Timeline({ step }: { step: number }) {
  return (
    <ol className="flex flex-col">
      {STEPS.map((s, i) => {
        const done = i < step || step === 5; const now = i === step && step < 5;
        const t = TONES[STEP_TONES[i]]; const I = STEP_ICONS[i];
        return (
          <li key={s} className="relative flex items-center gap-3 pb-3 last:pb-0">
            {i < STEPS.length - 1 && <span className="absolute left-[19px] top-10 bottom-0 w-1 rounded transition-colors duration-500" style={{ background: done ? t.fg : '#E2E8F0' }} />}
            {/* Étape faite : pastille en relief qui « tombe » en place ; en cours : soulevée et qui pulse */}
            <span key={done ? 'done' : now ? 'now' : 'off'} className={cx3('icon3d tabpop z-10 grid h-10 w-10 shrink-0 place-items-center rounded-xl', done && 'pop', now && 'pulse3d')}
              style={done || now ? { ...tile3d(STEP_TONES[i]), transform: now ? 'translateY(-2px) scale(1.08)' : undefined, ...(now ? { boxShadow: `${tile3d(STEP_TONES[i]).boxShadow}, 0 0 0 4px ${t.bg}` } : {}) }
                : { background: '#F1F5F9', color: '#94A3B8', boxShadow: 'inset 0 -3px 0 #E2E8F0' }}>
              {done ? <Check className="h-5 w-5" strokeWidth={3} /> : <I className="h-5 w-5" strokeWidth={2.1} />}
            </span>
            <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
              <span className={now ? 'font-extrabold' : done ? 'font-semibold' : 'font-medium text-slate-500'}>{s}</span>
              {now && <span className="rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ background: t.bg, color: t.text }}>En cours</span>}
              {done && <span className="text-xs font-semibold" style={{ color: t.text }}>Fait</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function OrdersList() {
  const nav = useNavigate();
  const canWrite = useCanWrite();
  const [f, setF] = useState<'cours' | 'pret' | 'livre'>('cours');
  const { data, loading } = useLoad(async () => {
    const [o, q, c] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('quotes').select('*').order('created_at', { ascending: false }).limit(30),
      supabase.from('clients').select('id, full_name')
    ]);
    return { o: must(o) as Order[], q: must(q) as Quote[], c: must(c) as Pick<Client, 'id' | 'full_name'>[] };
  });
  if (loading || !data) return <Loading />;
  const name = (id: string) => data.c.find((c) => c.id === id)?.full_name ?? '—';
  const list = data.o.filter((o) => (f === 'cours' ? o.step < 4 : f === 'pret' ? o.step === 4 : o.step === 5));
  return (
    <div className="flex flex-col gap-4">
      <TopBar icon={ShoppingBag} tone="violet" title="Commandes" right={canWrite ? <div className="flex gap-2"><Button size="sm" variant="ghost" onClick={() => nav('/devis/nouveau')}>Devis</Button><Button size="sm" onClick={() => nav('/commandes/nouvelle')}><Plus className="h-4 w-4" />Commande</Button></div> : undefined} />
      <Chips value={f} onChange={setF} options={[['cours', 'En fabrication'], ['pret', 'Prêtes'], ['livre', 'Livrées']]} />
      {list.length ? <List>{list.map((o, i) => (
        <Row key={o.id} onClick={() => nav(`/commandes/${o.id}`)} left={<Avatar name={name(o.client_id)} tone={i} />} title={name(o.client_id)}
          subtitle={`${o.number} · ${o.title}${o.due_date ? ' · ' + dateFr(o.due_date, { day: 'numeric', month: 'short' }) : ''}${o.created_by_name ? ' · par ' + o.created_by_name : ''}`} right={stepPill(o.step)} />
      ))}</List> : <Empty icon={ShoppingBag} tone="violet">Rien dans cette liste.</Empty>}
      <Section title="Derniers devis">
        {data.q.length ? <List>{data.q.map((q) => <Row key={q.id} onClick={() => nav(`/devis/${q.id}`)} title={name(q.client_id)} subtitle={`${q.number} · ${q.title} · ${money(q.total)}${q.created_by_name ? ' · par ' + q.created_by_name : ''}`} right={quotePill(q.status)} />)}</List> : <Empty icon={FileText} tone="violet">Aucun devis envoyé.</Empty>}
      </Section>
    </div>
  );
}

export function OrderDetail() {
  const { id = '' } = useParams();
  const toast = useToast();
  const { workshop, profile } = useAuth();
  const nav = useNavigate();
  const isOwner = profile?.role === 'tailor_owner';
  const [busy, setBusy] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [edit, setEdit] = useState({ title: '', fabric: '', price: '', due: '' });
  const [del, setDel] = useState<null | { kind: 'order' } | { kind: 'pay'; id: string; amount: number }>(null);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [wa, setWa] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Espèces');
  const { data, loading, reload } = useLoad(async () => {
    const o = must(await supabase.from('orders').select('*').eq('id', id).single()) as Order;
    const [c, p] = await Promise.all([
      supabase.from('clients').select('*').eq('id', o.client_id).single(),
      supabase.from('order_payments').select('*').eq('order_id', id).order('paid_at')
    ]);
    return { o, c: must(c) as Client, p: must(p) as OrderPayment[] };
  }, [id]);
  // Modifier : le patron, ou l'employé qui suit ce client
  const canWrite = useCanManage(data?.c);
  const wsWritable = useCanWrite();
  const { responsible, team } = useTeam();
  if (loading || !data) return <Loading />;
  const { o, c, p } = data;
  const paid = paidOf(p, o.id); const rest = Math.max(0, o.price - paid);
  const first = c.full_name.split(' ')[0];

  const next = async () => {
    setBusy(true);
    const { error } = await supabase.from('orders').update({ step: o.step + 1 }).eq('id', o.id);
    setBusy(false);
    if (error) return toast(errMsg(error), 'err');
    toast(`Étape « ${STEPS[o.step + 1]} » enregistrée${c.user_id ? ', client notifié' : ''}`); reload();
  };
  const back = async () => {
    setBusy(true);
    const { error } = await supabase.from('orders').update({ step: o.step - 1 }).eq('id', o.id);
    setBusy(false);
    if (error) return toast(errMsg(error), 'err');
    toast(`Retour à l'étape « ${STEPS[o.step - 1]} »`); reload();
  };
  const openEdit = () => { setEdit({ title: o.title, fabric: o.fabric || '', price: String(o.price), due: o.due_date || '' }); setEditOpen(true); };
  const saveEdit = async (e: FormEvent) => {
    e.preventDefault();
    const price = parseInt(edit.price.replace(/\D/g, ''), 10) || 0;
    if (!edit.title.trim()) return toast('Le modèle est obligatoire', 'err');
    setBusy(true);
    const { error } = await supabase.from('orders').update({ title: edit.title.trim(), fabric: edit.fabric.trim(), price, due_date: edit.due || null }).eq('id', o.id);
    setBusy(false);
    if (error) return toast(errMsg(error), 'err');
    setEditOpen(false); toast('Commande modifiée'); reload();
  };
  const confirmDelete = async () => {
    if (!del) return;
    setBusy(true);
    const r = del.kind === 'order'
      ? await supabase.from('orders').delete().eq('id', o.id).select('id')
      : await supabase.from('order_payments').delete().eq('id', del.id).select('id');
    setBusy(false);
    if (r.error) return toast(errMsg(r.error), 'err');
    if (!r.data?.length) return toast("Suppression refusée : seul le propriétaire de l'atelier peut supprimer.", 'err');
    if (del.kind === 'order') { toast(`Commande ${o.number} supprimée`); nav('/commandes', { replace: true }); return; }
    setDel(null); toast('Paiement supprimé'); reload();
  };
  const savePay = async (e: FormEvent) => {
    e.preventDefault();
    const a = parseInt(amount.replace(/\D/g, ''), 10);
    if (!a || a <= 0) return toast('Montant invalide', 'err');
    setBusy(true);
    const { data: np, error } = await supabase.from('order_payments').insert({ workshop_id: workshop!.id, order_id: o.id, amount: a, method, note: paid + a >= o.price ? 'Solde' : paid === 0 ? 'Avance' : 'Acompte' }).select('id').single();
    setBusy(false);
    if (error) return toast(errMsg(error), 'err');
    setPayOpen(false); toast(`${money(a)} enregistrés`); await reload();
    if (np) setReceiptId(np.id); // le reçu s'ouvre directement, prêt à être envoyé
  };
  const message = () => o.step === 4
    ? `Bonjour ${first}, votre ${o.title.toLowerCase()} (${o.number}) est prêt ! Vous pouvez passer le récupérer à l'atelier.${rest > 0 ? `\nReste à régler : ${money(rest)}.` : ''}\n${workshop?.name}`
    : `Bonjour ${first}, votre commande ${o.number} (${o.title}) avance : étape « ${STEPS[o.step]} ».${o.due_date ? ` Livraison prévue le ${dateFr(o.due_date, { day: 'numeric', month: 'long' })}.` : ''}${c.user_id ? `\nSuivi : ${appUrl()}/espace/commandes/${o.id}` : ''}\n${workshop?.name}`;

  return (
    <div className="flex flex-col gap-5">
      <TopBar icon={Scissors} tone="violet" title={o.number} back="/commandes"
        right={canWrite ? <Button size="sm" variant="ghost" onClick={openEdit}><Pencil className="h-4 w-4" />Modifier</Button> : undefined} />
      <Tilt className="rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-[#1E3A8A] p-5 text-white" style={{ boxShadow: 'inset 0 2px 0 rgba(255,255,255,.3), inset 0 -6px 0 rgba(0,0,0,.2), 0 26px 30px -18px rgba(30,58,138,.75)' }}>
        <div className="text-xs font-bold uppercase tracking-wider text-white/80">{c.full_name}</div>
        <div className="mt-1 text-2xl font-extrabold">{o.title}</div>
        {o.fabric && <div className="text-sm text-white/85">{o.fabric}</div>}
        <div className="mt-4"><Steps step={o.step} light /></div>
        <div className="mt-2 flex justify-between text-sm"><span>{STEPS[o.step]}</span>{o.due_date && <span>Livraison {dateFr(o.due_date, { day: 'numeric', month: 'short' })}</span>}</div>
        <div className="mt-3 border-t border-white/20 pt-2 text-xs text-white/80">Créée le {dateFr(o.created_at, { day: 'numeric', month: 'long' })}{o.created_by_name ? ` par ${o.created_by_name}` : ''}{team.length > 1 ? ` · client suivi par ${responsible(c.assigned_to)}` : ''}</div>
      </Tilt>
      {!canWrite && team.length > 1 && wsWritable && <Notice>Commande en lecture seule : ce client est suivi par {responsible(c.assigned_to)}. Seuls {responsible(c.assigned_to)} et le patron peuvent la modifier ou encaisser.</Notice>}
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-bold">Fabrication</h2>
          <Timeline step={o.step} />
          <div className="mt-4 flex flex-col gap-2">
            {o.step < 5 && canWrite && <Button onClick={next} loading={busy}>Passer à « {STEPS[o.step + 1]} »</Button>}
            {o.step > 0 && canWrite && <button type="button" onClick={back} disabled={busy} className="inline-flex items-center justify-center gap-1.5 py-1 text-sm font-semibold text-muted hover:text-ink"><Undo2 className="h-4 w-4" />Revenir à « {STEPS[o.step - 1]} »</button>}
            {c.phone && <Button variant="whatsapp" onClick={() => setWa(message())}><MessageCircle className="h-4 w-4" />Informer {first} sur WhatsApp</Button>}
            {c.phone && rest > 0 && <Button variant="soft" onClick={() => setWa(`Bonjour ${first}, j'espère que vous allez bien. Petit rappel pour votre commande ${o.number} (${o.title}) : il reste ${money(rest)} à régler${paid > 0 ? ` sur ${money(o.price)} (déjà payé : ${money(paid)})` : ''}. Vous pouvez payer en espèces à l'atelier ou par Orange Money / Wave. Merci beaucoup !\n${workshop?.name}`)}><MessageCircle className="h-4 w-4" />Rappeler le reste à payer</Button>}
          </div>
        </Card>
        <Card>
          <div className="mb-2 flex items-center justify-between"><h2 className="font-bold">Paiements</h2>{rest > 0 ? <Pill tone="warn">Reste {money(rest)}</Pill> : <Pill tone="ok">Soldé</Pill>}</div>
          <KV k="Prix convenu" v={money(o.price)} />
          {p.map((x) => <KV key={x.id} k={<>{x.note || 'Paiement'} <span className="text-xs">· {dateFr(x.paid_at, { day: 'numeric', month: 'short' })} · {x.method}{x.created_by_name ? ` · encaissé par ${x.created_by_name}` : ''}</span></>}
            v={<span className="inline-flex items-center gap-1.5">{money(x.amount)}<button type="button" aria-label={`Reçu ${x.receipt_no ?? ''}`} title="Reçu" onClick={() => setReceiptId(x.id)} className="grid h-7 w-7 place-items-center rounded-lg text-brand-600 hover:bg-brand-50"><ReceiptText className="h-4 w-4" /></button>{isOwner && canWrite && <button type="button" aria-label="Supprimer ce paiement" onClick={() => setDel({ kind: 'pay', id: x.id, amount: x.amount })} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>}</span>} />)}
          <KV strong k="Total payé" v={money(paid)} />
          {rest > 0 && canWrite && <Button variant="soft" className="mt-3 w-full" onClick={() => { setAmount(String(rest)); setPayOpen(true); }}><Plus className="h-4 w-4" />Enregistrer un paiement</Button>}
        </Card>
      </div>
      {'photos' in o && (
        <div className="grid gap-5 md:grid-cols-2">
          <OrderFiche order={o} canWrite={canWrite} onSaved={reload} />
          <OrderPhotos order={o} workshopId={o.workshop_id} canWrite={canWrite} onSaved={reload} />
        </div>
      )}
      {isOwner && canWrite && <Button variant="danger" className="self-start" onClick={() => setDel({ kind: 'order' })}><Trash2 className="h-4 w-4" />Supprimer la commande</Button>}
      <Sheet open={editOpen} onClose={() => setEditOpen(false)} title={`Modifier ${o.number}`}>
        <form onSubmit={saveEdit} className="flex flex-col gap-4">
          <Field label="Modèle"><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} required /></Field>
          <Field label="Tissu"><Input value={edit.fabric} onChange={(e) => setEdit({ ...edit, fabric: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Prix (FCFA)"><Input inputMode="numeric" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} required /></Field>
            <Field label="Livraison"><Input type="date" value={edit.due} onChange={(e) => setEdit({ ...edit, due: e.target.value })} /></Field>
          </div>
          <Button type="submit" loading={busy}>Enregistrer</Button>
        </form>
      </Sheet>
      <ConfirmSheet open={!!del} onClose={() => setDel(null)} busy={busy} onConfirm={confirmDelete}
        title={del?.kind === 'order' ? `Supprimer ${o.number} ?` : 'Supprimer ce paiement ?'}
        text={del?.kind === 'order' ? `La commande « ${o.title} » et ses ${p.length} paiement(s) seront définitivement effacés. Cette action est irréversible.` : del?.kind === 'pay' ? `Le paiement de ${money(del.amount)} sera effacé et le reste à payer recalculé. Cette action est irréversible.` : ''} />
      <Sheet open={payOpen} onClose={() => setPayOpen(false)} title="Enregistrer un paiement">
        <form onSubmit={savePay} className="flex flex-col gap-4">
          <div className="text-sm text-muted">{o.number} · reste {money(rest)}</div>
          <Field label="Montant reçu (FCFA)"><Input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} required /></Field>
          <Chips value={method} onChange={setMethod} options={[['Espèces', 'Espèces'], ['Orange Money', 'Orange Money'], ['Wave', 'Wave'], ['Moov Money', 'Moov Money']]} />
          <Button type="submit" loading={busy}>Enregistrer</Button>
        </form>
      </Sheet>
      <WhatsAppSheet open={!!wa} onClose={() => setWa(null)} to={c.full_name} phone={c.phone} text={wa ?? ''} />
      {(() => {
        const rp = p.find((x) => x.id === receiptId);
        const after = rp ? Math.max(0, o.price - p.filter((x) => new Date(x.paid_at) <= new Date(rp.paid_at)).reduce((s2, x) => s2 + x.amount, 0)) : 0;
        return <ReceiptSheet data={rp && workshop ? orderReceipt(workshop, c, o, p, rp) : null} onClose={() => setReceiptId(null)}
          filename={`Recu-${rp?.receipt_no ?? 'paiement'}-${o.number}`} phone={c.phone || ''}
          shareText={rp ? `Bonjour ${first}, voici votre reçu ${rp.receipt_no ?? ''} : ${money(rp.amount)} reçus pour la commande ${o.number} (${o.title}).${after > 0 ? ` Reste à payer : ${money(after)}.` : ' Commande soldée, merci !'}\n${workshop?.name ?? ''}` : ''} />;
      })()}
    </div>
  );
}

/** Clients qu'on peut choisir pour un devis ou une commande : tous pour le patron, les siens pour un employé. */
function useClients() {
  const { profile } = useAuth();
  return useLoad(async () => {
    const all = must(await supabase.from('clients').select('*').order('full_name')) as Client[];
    return profile?.role === 'tailor_owner' ? all : all.filter((c) => c.assigned_to === profile?.id);
  }, [profile?.id]);
}

export function OrderNew() {
  const nav = useNavigate();
  const toast = useToast();
  const { workshop } = useAuth();
  const [sp] = useSearchParams();
  const { data: clients, loading } = useClients();
  const quoteId = sp.get('devis');
  const [f, setF] = useState({ client: sp.get('client') ?? '', title: sp.get('modele') ?? '', fabric: '', price: sp.get('prix') ?? '', due: '', deposit: sp.get('avance') ?? '', method: 'Espèces' });
  const [busy, setBusy] = useState(false);
  const [extras, setExtras] = useState(false);
  const [fiche, setFiche] = useState('');
  const [pics, setPics] = useState<{ file: File; kind: PhotoKind }[]>([]);
  useEffect(() => { extrasReady().then(setExtras); }, []);
  const { data: fiches } = useLoad(async () => {
    if (!f.client) return [];
    const { data: m } = await supabase.from('measurements').select('*').eq('client_id', f.client).order('taken_at', { ascending: false });
    return groupFiches((m ?? []) as Measurement[]).map((g) => g[0]);
  }, [f.client]);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  if (loading) return <Loading />;
  if (!clients?.length) return <div className="flex flex-col gap-4"><TopBar icon={ShoppingBag} tone="blue" title="Nouvelle commande" back /><Empty>Ajoutez d'abord un client. <button className="font-semibold text-brand-700" onClick={() => nav('/clients/nouveau')}>Nouveau client</button></Empty></div>;
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    const price = parseInt(f.price.replace(/\D/g, ''), 10) || 0;
    const { data, error } = await supabase.from('orders').insert({ workshop_id: workshop!.id, client_id: f.client, quote_id: quoteId || null, title: f.title, fabric: f.fabric, price, due_date: f.due || null, ...(extras && fiche ? { measure_fiche: fiche } : {}) }).select().single();
    if (error) { setBusy(false); return toast(errMsg(error), 'err'); }
    // Photos facultatives : envoyées après la création (une erreur n'empêche pas la commande)
    if (extras && pics.length) {
      try {
        const photos = [];
        for (const p of pics) photos.push({ path: await uploadPhoto(workshop!.id, data.id, p.file), kind: p.kind });
        await supabase.from('orders').update({ photos }).eq('id', data.id);
      } catch { toast('Commande créée, mais une photo n\'a pas pu être envoyée. Ajoutez-la depuis la commande.', 'err'); }
    }
    const dep = parseInt(f.deposit.replace(/\D/g, ''), 10) || 0;
    if (dep > 0) await supabase.from('order_payments').insert({ workshop_id: workshop!.id, order_id: data.id, amount: dep, method: f.method, note: 'Avance' });
    setBusy(false); toast(`Commande ${data.number} créée`);
    nav(`/commandes/${data.id}`, { replace: true });
  };
  return (
    <form onSubmit={submit} className="flex max-w-xl flex-col gap-4">
      <TopBar icon={ShoppingBag} tone="blue" title="Nouvelle commande" back />
      <Field label="Client"><Select value={f.client} onChange={set('client')} required><option value="">Choisir un client</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}</Select></Field>
      <Field label="Modèle"><Input value={f.title} onChange={set('title')} placeholder="Ex. Grand boubou bazin brodé" required /></Field>
      <Field label="Tissu"><Input value={f.fabric} onChange={set('fabric')} placeholder="Ex. Bazin riche indigo, fourni par le client" /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Prix convenu (FCFA)"><Input inputMode="numeric" value={f.price} onChange={set('price')} required /></Field>
        <Field label="Date de livraison"><Input type="date" value={f.due} onChange={set('due')} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Avance reçue (FCFA)"><Input inputMode="numeric" value={f.deposit} onChange={set('deposit')} placeholder="0" /></Field>
        <Field label="Moyen"><Select value={f.method} onChange={set('method')}>{['Espèces', 'Orange Money', 'Wave', 'Moov Money'].map((m) => <option key={m}>{m}</option>)}</Select></Field>
      </div>
      {extras && (
        <Card>
          <div className="mb-1 font-bold">Mesures et photos <span className="text-sm font-medium text-muted">(facultatif)</span></div>
          <p className="mb-3 text-sm text-muted">Vous pouvez aussi les ajouter plus tard, depuis la commande.</p>
          <Field label="Fiche de mesures">
            {fiches?.length
              ? <Select value={fiche} onChange={(e) => setFiche(e.target.value)}><option value="">Aucune pour l'instant</option>{fiches.map((x) => <option key={x.name} value={x.name}>{x.name}{x.genre ? ` · ${genreLabel(x.genre)}` : ''}</option>)}</Select>
              : <p className="text-sm text-muted">{f.client ? 'Ce client n\'a pas encore de fiche de mesures.' : 'Choisissez d\'abord le client.'}</p>}
          </Field>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {([['modele', 'Photo du modèle'], ['tissu', 'Photo du tissu']] as [PhotoKind, string][]).map(([kind, label]) => {
              const n = pics.filter((p) => p.kind === kind).length;
              return (
                <label key={kind} className="press flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50 px-2 py-4 text-center text-sm font-semibold text-brand-700">
                  <Camera className="h-6 w-6" />{label}
                  <span className="text-xs font-medium text-muted">{n ? `${n} photo${n > 1 ? 's' : ''} choisie${n > 1 ? 's' : ''}` : 'Appareil photo ou galerie'}</span>
                  <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { const files = Array.from(e.target.files ?? []); setPics([...pics.filter((p) => p.kind !== kind), ...files.slice(0, 6).map((file) => ({ file, kind }))]); }} />
                </label>
              );
            })}
          </div>
        </Card>
      )}
      <Button type="submit" loading={busy}>Créer la commande</Button>
    </form>
  );
}

/** Message WhatsApp d'un devis (envoi ou renvoi). */
function quoteText(q: Quote, c: Client, workshopName?: string) {
  return `Bonjour ${c.full_name.split(' ')[0]}, voici votre devis ${q.number} – ${q.title} :\n${q.lines.map((l) => `• ${l.label} : ${money(l.amount)}`).join('\n')}\nTotal : ${money(q.total)}\nAvance : ${money(q.deposit)} · Délai : ${q.delay}\n${c.user_id ? `\nAcceptez ou refusez-le dans votre espace : ${appUrl()}/espace/devis/${q.id}` : '\nRépondez à ce message pour confirmer.'}\n${workshopName ?? ''}`;
}

export function QuoteDetail() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const { workshop } = useAuth();
  const toast = useToast();
  const [wa, setWa] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const { data, loading, error } = useLoad(async () => {
    const q = must(await supabase.from('quotes').select('*').eq('id', id).single()) as Quote;
    const [c, o] = await Promise.all([
      supabase.from('clients').select('*').eq('id', q.client_id).single(),
      supabase.from('orders').select('id, number, step').eq('quote_id', id).limit(1)
    ]);
    return { q, c: must(c) as Client, o: (must(o) as Pick<Order, 'id' | 'number' | 'step'>[])[0] };
  }, [id]);
  const canWrite = useCanManage(data?.c); // patron ou employé qui suit ce client
  if (error) return <div className="flex flex-col gap-4"><TopBar icon={FileText} tone="violet" title="Devis" back="/commandes" /><Notice>Impossible d'ouvrir ce devis. Vérifiez votre connexion puis réessayez.</Notice></div>;
  if (loading || !data) return <Loading />;
  const { q, c, o } = data;
  const remove = async () => {
    setBusy(true);
    const r = await supabase.from('quotes').delete().eq('id', q.id).select('id');
    setBusy(false);
    if (r.error) return toast(errMsg(r.error), 'err');
    if (!r.data?.length) return toast('Ce devis ne peut plus être supprimé.', 'err');
    toast(`Devis ${q.number} supprimé`); nav('/commandes', { replace: true });
  };
  const editable = canWrite && (q.status === 'sent' || q.status === 'draft');
  const toOrder = () => nav(`/commandes/nouvelle?client=${c.id}&devis=${q.id}&modele=${encodeURIComponent(q.title)}&prix=${q.total}&avance=${q.deposit}`);
  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <TopBar icon={FileText} tone="violet" title={q.number} back="/commandes"
        right={editable ? <Button size="sm" variant="ghost" onClick={() => nav(`/devis/${q.id}/modifier`)}><Pencil className="h-4 w-4" />Modifier</Button> : undefined} />
      <Tilt className="rounded-3xl bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] p-5 text-white" style={{ boxShadow: 'inset 0 2px 0 rgba(255,255,255,.3), inset 0 -6px 0 rgba(0,0,0,.2), 0 26px 30px -18px rgba(91,33,182,.75)' }}>
        <div className="flex items-start justify-between gap-3">
          <button onClick={() => nav(`/clients/${c.id}`)} className="text-left text-xs font-bold uppercase tracking-wider text-white/80 hover:text-white">{c.full_name} ›</button>
          <span className="shrink-0 rounded-full bg-white px-0.5 py-0.5">{quotePill(q.status)}</span>
        </div>
        <div className="mt-1 text-2xl font-extrabold">{q.title}</div>
        <div className="mt-3 text-3xl font-extrabold tabular-nums">{money(q.total)}</div>
        <div className="mt-1 text-sm text-white/85">Envoyé le {dateFr(q.created_at, { day: 'numeric', month: 'long' })}{q.created_by_name ? ` par ${q.created_by_name}` : ''}{q.responded_at ? ` · réponse le ${dateFr(q.responded_at, { day: 'numeric', month: 'long' })}` : ''}</div>
      </Tilt>
      <Card>
        <h2 className="mb-2 font-bold">Détail</h2>
        {q.lines.map((l, i) => <KV key={i} k={l.label} v={money(l.amount)} />)}
        <KV strong k="Total" v={money(q.total)} />
        <KV k="Avance demandée" v={money(q.deposit)} />
        <KV k="Délai" v={q.delay || '—'} />
      </Card>
      {o ? (
        <Card onClick={() => nav(`/commandes/${o.id}`)}>
          <div className="flex items-center justify-between gap-3"><div><div className="text-sm text-muted">Commande liée</div><div className="font-bold">{o.number}</div></div>{stepPill(o.step)}</div>
        </Card>
      ) : q.status === 'refused' ? <Notice>Le client a refusé ce devis.</Notice> : (
        <div className="flex flex-col gap-2">
          {c.phone && <Button variant="whatsapp" onClick={() => setWa(true)}><MessageCircle className="h-4 w-4" />Renvoyer sur WhatsApp</Button>}
          {canWrite && <Button variant="soft" onClick={toOrder}><Plus className="h-4 w-4" />Le client a accepté : créer la commande</Button>}
          {!c.user_id && <div className="text-xs text-muted">Ce client n'a pas d'espace en ligne : s'il confirme par WhatsApp, créez la commande vous-même.</div>}
        </div>
      )}
      {canWrite && q.status !== 'accepted' && <Button variant="danger" className="self-start" onClick={() => setDelOpen(true)}><Trash2 className="h-4 w-4" />Supprimer le devis</Button>}
      <ConfirmSheet open={delOpen} onClose={() => setDelOpen(false)} busy={busy} onConfirm={remove} title={`Supprimer ${q.number} ?`}
        text={`Le devis « ${q.title} » (${money(q.total)}) sera définitivement effacé${c.user_id ? ' et disparaîtra de l\'espace du client' : ''}. Cette action est irréversible.`} />
      <WhatsAppSheet open={wa} onClose={() => setWa(false)} to={c.full_name} phone={c.phone} text={quoteText(q, c, workshop?.name)} />
    </div>
  );
}

export function QuoteNew() {
  const nav = useNavigate();
  const toast = useToast();
  const { workshop } = useAuth();
  const [sp] = useSearchParams();
  const { id: editId } = useParams();
  const existing = useLoad(async () => (editId ? (must(await supabase.from('quotes').select('*').eq('id', editId).single()) as Quote) : null), [editId]);
  const { data: clients, loading } = useClients();
  const [client, setClient] = useState(sp.get('client') ?? '');
  const [title, setTitle] = useState('');
  const [lines, setLines] = useState<{ label: string; amount: string }[]>([{ label: 'Façon', amount: '' }]);
  const [deposit, setDeposit] = useState('');
  const [delay, setDelay] = useState('14 jours');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ text: string; c: Client } | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  useEffect(() => {
    const q = existing.data;
    if (!q) return;
    setClient(q.client_id); setTitle(q.title); setDelay(q.delay); setDeposit(String(q.deposit));
    setLines(q.lines.map((l) => ({ label: l.label, amount: String(l.amount) })));
  }, [existing.data]);
  const total = useMemo(() => lines.reduce((s, l) => s + (parseInt(l.amount.replace(/\D/g, ''), 10) || 0), 0), [lines]);

  if (loading || existing.loading) return <Loading />;
  if (editId && existing.data && !['sent', 'draft'].includes(existing.data.status)) return <div className="flex flex-col gap-4"><TopBar icon={FileText} tone="violet" title="Modifier le devis" back /><Notice>Ce devis a déjà reçu une réponse du client : il ne peut plus être modifié.</Notice></div>;
  if (!clients?.length) return <div className="flex flex-col gap-4"><TopBar icon={FileText} tone="violet" title="Nouveau devis" back /><Empty>Ajoutez d'abord un client. <button className="font-semibold text-brand-700" onClick={() => nav('/clients/nouveau')}>Nouveau client</button></Empty></div>;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = lines.filter((l) => l.label.trim()).map((l) => ({ label: l.label.trim(), amount: parseInt(l.amount.replace(/\D/g, ''), 10) || 0 }));
    if (!clean.length || total <= 0) return toast('Ajoutez au moins une ligne avec un montant.', 'err');
    setBusy(true);
    const dep = deposit ? parseInt(deposit.replace(/\D/g, ''), 10) || 0 : Math.round(total / 2);
    if (editId) {
      const { error } = await supabase.from('quotes').update({ title, lines: clean, deposit: dep, delay }).eq('id', editId);
      setBusy(false);
      if (error) return toast(errMsg(error), 'err');
      toast('Devis modifié. Pensez à le renvoyer au client.'); nav(`/devis/${editId}`, { replace: true });
      return;
    }
    const { data, error } = await supabase.from('quotes').insert({ workshop_id: workshop!.id, client_id: client, title, lines: clean, deposit: dep, delay, status: 'sent' }).select().single();
    setBusy(false);
    if (error) return toast(errMsg(error), 'err');
    const c = clients.find((x) => x.id === client)!;
    const text = quoteText(data as Quote, c, workshop?.name);
    setSavedId(data.id);
    if (c.phone) setSent({ text, c }); else { toast(`Devis ${data.number} enregistré`); nav(`/devis/${data.id}`, { replace: true }); }
  };

  return (
    <form onSubmit={submit} className="flex max-w-2xl flex-col gap-4">
      <TopBar icon={FileText} tone="violet" title={editId ? `Modifier ${existing.data?.number ?? 'le devis'}` : 'Nouveau devis'} back />
      <Field label="Client"><Select value={client} onChange={(e) => setClient(e.target.value)} required disabled={!!editId}><option value="">Choisir un client</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}{c.user_id ? '' : ' (sans espace)'}</option>)}</Select></Field>
      <Field label="Modèle"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Robe de soirée bazin" required /></Field>
      <Card>
        <h2 className="mb-3 font-bold">Lignes du devis</h2>
        <div className="flex flex-col gap-2">
          {lines.map((l, i) => (
            <div key={i} className="flex gap-2">
              <Input aria-label="Libellé" value={l.label} placeholder="Libellé" onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
              <Input aria-label="Montant" className="!w-32" inputMode="numeric" value={l.amount} placeholder="FCFA" onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)))} />
              {lines.length > 1 && <button type="button" aria-label="Supprimer la ligne" className="grid w-10 shrink-0 place-items-center rounded-xl text-muted hover:bg-canvas" onClick={() => setLines(lines.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>}
            </div>
          ))}
        </div>
        <button type="button" className="mt-2 text-sm font-semibold text-brand-700" onClick={() => setLines([...lines, { label: '', amount: '' }])}>+ Ajouter une ligne</button>
        <div className="mt-3"><KV strong k="Total" v={money(total)} /></div>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Avance demandée (FCFA)" hint="Par défaut : 50 % du total"><Input inputMode="numeric" value={deposit} onChange={(e) => setDeposit(e.target.value)} placeholder={String(Math.round(total / 2))} /></Field>
        <Field label="Délai"><Input value={delay} onChange={(e) => setDelay(e.target.value)} /></Field>
      </div>
      {!editId && client && !clients.find((c) => c.id === client)?.user_id && <Notice>Ce client n'a pas encore activé son espace : il recevra le détail du devis sur WhatsApp. Invitez-le depuis sa fiche pour qu'il puisse accepter en ligne.</Notice>}
      {editId ? <Button type="submit" loading={busy}>Enregistrer les modifications</Button>
        : <Button type="submit" loading={busy}><MessageCircle className="h-4 w-4" />Enregistrer et envoyer par WhatsApp</Button>}
      <WhatsAppSheet open={!!sent} onClose={() => { setSent(null); nav(savedId ? `/devis/${savedId}` : '/commandes', { replace: true }); }} to={sent?.c.full_name ?? ''} phone={sent?.c.phone ?? ''} text={sent?.text ?? ''} />
    </form>
  );
}
