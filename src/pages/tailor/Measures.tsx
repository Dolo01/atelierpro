import { useMemo, useRef, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, Ruler, Trash2, Check, PencilLine, MessageCircle } from 'lucide-react';
import { supabase, errMsg } from '../../lib/supabase';
import { must, useAuth, useLoad } from '../../lib/auth';
import { dateFr } from '../../lib/format';
import type { Client, Measurement } from '../../lib/types';
import { BODIES, DEFAULT_FICHE, FICHE_SUGGEST, genreLabel, groupFiches, libreKey, type Fiche, type Genre } from '../../lib/measures';
import { BodyMap, FicheTiles, MeasurePopup } from '../../components/BodyMap';
import { Button, Card, Chips, Empty, Field, Input, List, Loading, Notice, Pill, Row, Section, Sheet, TopBar, useToast } from '../../components/ui';
import { useCanManage } from './Clients';
import { ReceiptSheet } from '../../components/ReceiptSheet';
import { displayPhone } from '../../lib/format';
import type { ReceiptData } from '../../lib/receipt';
import type { Workshop } from '../../lib/types';

/** Fiche de mesures en image (même présentation que les reçus), à envoyer sur WhatsApp. */
function ficheImage(w: Workshop, c: Client, f: Fiche): ReceiptData {
  return {
    issuer: { name: w.name, lines: [[w.city, w.phone ? displayPhone(w.phone) : ''].filter(Boolean).join(' · ') || 'Atelier de couture'] },
    title: 'Fiche de mesures',
    number: '',
    date: `Prises le ${dateFr(f.m.taken_at, { day: 'numeric', month: 'long', year: 'numeric' })}${f.m.created_by_name ? ` par ${f.m.created_by_name}` : ''}`,
    partyLabel: 'Client',
    partyName: c.full_name,
    partyLines: [`Fiche « ${f.name} »${f.genre ? ` · ${genreLabel(f.genre)}` : ''}`, c.phone ? displayPhone(c.phone) : ''].filter(Boolean),
    amountLabel: '', amount: '',
    rows: f.items.map((it) => [it.l, `${it.v} cm`] as [string, string]),
    footer: ['Mesures en centimètres', `${w.name} · fiche générée avec Neka Atelier`]
  };
}

interface Draft { prise: string; name: string; genre: Genre; vals: Record<string, string>; libres: { l: string; v: string }[] }

const num = (s: string) => { const n = parseFloat(s.replace(',', '.')); return !isNaN(n) && n > 0 ? Math.round(n * 10) / 10 : null; };

export function ClientMeasures() {
  const { id = '' } = useParams();
  const toast = useToast();
  const { workshop } = useAuth();
  const { data, loading, reload } = useLoad(async () => {
    const [c, m] = await Promise.all([
      supabase.from('clients').select('*').eq('id', id).single(),
      supabase.from('measurements').select('*').eq('client_id', id).order('taken_at', { ascending: false })
    ]);
    return { c: must(c) as Client, list: must(m) as Measurement[] };
  }, [id]);
  const canWrite = useCanManage(data?.c);
  const groups = useMemo(() => groupFiches(data?.list ?? []), [data]);
  const [active, setActive] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [libre, setLibre] = useState<{ l: string; v: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const saved = useRef(false);
  const [show, setShow] = useState(false);
  const [toDel, setToDel] = useState<Fiche | null>(null);
  const [share, setShare] = useState<Fiche | null>(null);
  const timer = useRef<number>();

  if (loading || !data) return <Loading />;
  const title = `Mesures · ${data.c.full_name}`;
  const lastGenre = (groups.find((g) => g[0].genre)?.[0].genre ?? 'F') as Genre;
  const group = groups.find((g) => g[0].name.toLowerCase() === active) ?? groups[0];

  const newPrise = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
  const openNew = () => setDraft({ prise: newPrise(), name: '', genre: lastGenre, vals: {}, libres: [] });
  const openEdit = (f: Fiche) => {
    const genre = f.genre ?? lastGenre;
    const keys = new Set(BODIES[genre].defs.map((d) => d.k));
    const vals: Record<string, string> = {}; const libres: Draft['libres'] = [];
    f.items.forEach((it) => { if (!it.libre && keys.has(it.k)) vals[it.k] = String(it.v); else libres.push({ l: it.l, v: String(it.v) }); });
    setDraft({ prise: newPrise(), name: f.name, genre, vals, libres });
  };

  // Saisie d'un point : enregistre puis passe au point suivant encore vide
  // La ligne de la mesure s'allume et s'anime, puis la fenêtre s'ouvre
  const light = (k: string | null, val = '') => {
    window.clearTimeout(timer.current); setShow(false); setSel(k); setInput(val);
    if (k) timer.current = window.setTimeout(() => setShow(true), 650);
  };
  const pick = (k: string) => light(k, draft?.vals[k] ?? '');
  // Chaque mesure est enregistrée tout de suite : une ligne par enregistrement, toutes avec le même
  // identifiant de prise (_prise) ; l'historique ne garde que la dernière ligne de chaque prise.
  const persist = async (d: Draft, what: string) => {
    const name = d.name.trim() || DEFAULT_FICHE;
    const values: Record<string, number | string> = { _fiche: name, _genre: d.genre, _prise: d.prise };
    BODIES[d.genre].defs.forEach((x) => { const n = num(d.vals[x.k] ?? ''); if (n != null) values[x.k] = n; });
    d.libres.forEach((x) => { const n = num(x.v); if (x.l.trim() && n != null) values[libreKey(x.l)] = n; });
    setBusy(true);
    const { error } = await supabase.from('measurements').insert({ workshop_id: workshop!.id, client_id: id, values });
    setBusy(false);
    if (error) return toast(errMsg(error), 'err');
    saved.current = true;
    toast(`${what} : enregistré.`);
  };
  const update = (d: Draft, what: string) => { setDraft(d); void persist(d, what); };

  const saveOne = (e?: FormEvent) => {
    e?.preventDefault();
    if (!draft || !sel) return;
    const n = num(input);
    if (n == null) return toast('Entrez un nombre en centimètres.', 'err');
    const vals = { ...draft.vals, [sel]: String(n) };
    const def = BODIES[draft.genre].defs.find((d) => d.k === sel)!;
    update({ ...draft, vals }, def.l);
    const defs = BODIES[draft.genre].defs; const i = defs.findIndex((d) => d.k === sel);
    const next = [...defs.slice(i + 1), ...defs.slice(0, i)].find((d) => !vals[d.k]);
    light(next ? next.k : null);
  };
  const finish = () => { setDraft(null); setSel(null); if (saved.current) { if (draft) setActive((draft.name.trim() || DEFAULT_FICHE).toLowerCase()); reload(); } saved.current = false; };

  // Supprimer une prise faite par erreur (toutes les lignes de la même prise)
  const delPrise = async () => {
    if (!toDel) return;
    const prise = (toDel.m.values as Record<string, unknown>)._prise;
    setBusy(true);
    const q = supabase.from('measurements').delete().eq('client_id', id);
    const { error } = typeof prise === 'string' ? await q.eq('values->>_prise', prise) : await q.eq('id', toDel.m.id);
    setBusy(false);
    if (error) return toast(errMsg(error), 'err');
    toast('Prise de mesures supprimée.'); setToDel(null); reload();
  };

  // ---------- Saisie ----------
  if (draft) {
    const defs = BODIES[draft.genre].defs;
    const done = defs.filter((d) => draft.vals[d.k]).length;
    const selDef = defs.find((d) => d.k === sel);
    const sugg = FICHE_SUGGEST[draft.genre].filter((s) => s.toLowerCase() !== draft.name.trim().toLowerCase());
    return (
      <div className="flex max-w-2xl flex-col gap-4">
        <TopBar icon={Ruler} tone="teal" title={title} right={<Button size="sm" loading={busy} onClick={finish}><Check className="h-4 w-4" />Terminé</Button>} />
        <Card>
          <Field label="Nom de la fiche"><Input value={draft.name} placeholder="Ex. Boubou, Pantalon, Robe…" onChange={(e) => setDraft({ ...draft, name: e.target.value })} onBlur={() => { if (saved.current) void persist(draft, 'Nom de la fiche'); }} /></Field>
          <div className="mt-2 flex flex-wrap gap-1.5">{sugg.map((s) => <button key={s} type="button" className="press rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-slate-700" onClick={() => (saved.current ? update({ ...draft, name: s }, 'Nom de la fiche') : setDraft({ ...draft, name: s }))}>{s}</button>)}</div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <Chips value={draft.genre} onChange={(g) => { setSel(null); if (saved.current) update({ ...draft, genre: g }, 'Type de tenue'); else setDraft({ ...draft, genre: g }); }} options={[['H', 'Homme'], ['F', 'Femme']]} />
            <span className="text-sm font-bold text-muted tabular-nums">{done} / {defs.length}</span>
          </div>
        </Card>
        <p className="text-sm text-muted">Touchez un point sur le corps ou une tuile, tapez la valeur, puis « Enregistrer » : la mesure est enregistrée tout de suite. « Autres » ajoute une mesure libre.</p>
        <BodyMap genre={draft.genre} values={draft.vals} sel={sel} onPick={pick} onOther={() => setLibre({ l: '', v: '' })} />

        <Section title="Mesures libres" action={<Button size="sm" variant="ghost" onClick={() => setLibre({ l: '', v: '' })}><Plus className="h-4 w-4" />Ajouter</Button>}>
          {draft.libres.length ? <List>{draft.libres.map((x, i) => (
            <Row key={i} title={x.l} subtitle={`${x.v} cm`} right={<button type="button" aria-label={`Retirer ${x.l}`} className="grid h-9 w-9 place-items-center rounded-lg text-red-600 hover:bg-red-50" onClick={() => update({ ...draft, libres: draft.libres.filter((_, j) => j !== i) }, 'Changement')}><Trash2 className="h-4 w-4" /></button>} />
          ))}</List> : <p className="text-sm text-muted">Une mesure qui n'est pas sur le corps ? Ajoutez-la avec son nom (ex. Tour de tête, Longueur manche courte).</p>}
        </Section>

        {selDef && show && <MeasurePopup genre={draft.genre} label={selDef.l} value={input} onChange={setInput} onSave={() => saveOne()} onClose={() => light(null)}
          onClear={draft.vals[selDef.k] ? () => { setInput(''); const vals = { ...draft.vals }; delete vals[selDef.k]; update({ ...draft, vals }, 'Changement'); light(null); } : undefined} />}
        <Sheet open={!!libre} onClose={() => setLibre(null)} title="Mesure libre">
          {libre && (
            <form className="flex flex-col gap-3" onSubmit={(e) => {
              e.preventDefault();
              if (!libre.l.trim()) return toast('Donnez un nom à la mesure.', 'err');
              if (num(libre.v) == null) return toast('Entrez la valeur en centimètres.', 'err');
              update({ ...draft, libres: [...draft.libres.filter((x) => x.l.trim().toLowerCase() !== libre.l.trim().toLowerCase()), { l: libre.l.trim(), v: String(num(libre.v)) }] }, libre.l.trim()); setLibre(null);
            }}>
              <Field label="Nom de la mesure"><Input autoFocus value={libre.l} placeholder="Ex. Tour de tête" onChange={(e) => setLibre({ ...libre, l: e.target.value })} /></Field>
              <Field label="Valeur (cm)"><Input inputMode="decimal" value={libre.v} onChange={(e) => setLibre({ ...libre, v: e.target.value })} /></Field>
              <Button type="submit">Ajouter</Button>
            </form>
          )}
        </Sheet>
      </div>
    );
  }

  // ---------- Consultation ----------
  if (!groups.length) return (
    <div className="flex flex-col gap-4">
      <TopBar icon={Ruler} tone="teal" title={title} back />
      <Empty icon={Ruler} tone="teal">Aucune mesure enregistrée.{canWrite && <> <button className="font-semibold text-brand-700" onClick={openNew}>Créer la première fiche</button></>}</Empty>
    </div>
  );
  const [f, prev] = group;
  const onBody = new Set(f.genre ? BODIES[f.genre].defs.map((d) => d.k) : []);
  const libres = f.items.filter((it) => it.libre || !onBody.has(it.k));
  const changed = prev ? f.items.filter((it) => !it.libre && prev.items.some((x) => x.k === it.k && x.v !== it.v)) : [];
  return (
    <div className="flex flex-col gap-4">
      <TopBar icon={Ruler} tone="teal" title={title} back />
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {groups.map((g) => {
          const on = g === group;
          return <button key={g[0].name} type="button" onClick={() => setActive(g[0].name.toLowerCase())} aria-pressed={on}
            className={`press shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${on ? 'border-brand-600 bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-[inset_0_-3px_0_rgba(0,0,0,0.2)]' : 'border-line bg-white text-slate-700'}`}>{g[0].name}</button>;
        })}
        {canWrite && <button type="button" onClick={openNew} className="press flex shrink-0 items-center gap-1 rounded-full border border-dashed border-brand-300 bg-brand-50 px-3.5 py-1.5 text-sm font-semibold text-brand-700"><Plus className="h-4 w-4" />Nouvelle fiche</button>}
      </div>
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-lg font-extrabold">{f.name}{f.genre && <Pill tone="blue">{genreLabel(f.genre)}</Pill>}</div>
            <div className="text-sm text-muted">Prise le {dateFr(f.m.taken_at)}{f.m.created_by_name ? ` par ${f.m.created_by_name}` : ''}{prev ? ` · comparée au ${dateFr(prev.m.taken_at)}` : ''}</div>
          </div>
          {canWrite && <div className="flex shrink-0 flex-col items-end gap-1">
            <Button size="sm" variant="ghost" onClick={() => openEdit(f)}><PencilLine className="h-4 w-4" />Nouvelle prise</Button>
            <button type="button" onClick={() => setToDel(f)} className="inline-flex items-center gap-1 text-xs font-semibold text-red-600"><Trash2 className="h-3.5 w-3.5" />Supprimer cette prise</button>
          </div>}
        </div>
      </Card>
      <Button variant="whatsapp" className="self-start" onClick={() => setShare(f)}><MessageCircle className="h-4 w-4" />Envoyer la fiche en image</Button>
      {f.genre
        ? <BodyMap genre={f.genre} values={Object.fromEntries(f.items.map((it) => [it.k, it.v]))} readOnly />
        : <FicheTiles f={f} prev={prev} />}
      {f.genre && libres.length > 0 && <Section title="Autres mesures"><FicheTiles f={{ ...f, items: libres }} prev={prev} /></Section>}
      {f.genre && changed.length > 0 && <Section title="Écart avec la prise précédente"><FicheTiles f={{ ...f, items: changed }} prev={prev} /></Section>}
      <ReceiptSheet data={share && workshop ? ficheImage(workshop, data.c, share) : null} onClose={() => setShare(null)}
        filename={`Mesures-${share?.name ?? ''}-${data.c.full_name}`.replace(/\s+/g, '-')} phone={data.c.phone || ''}
        shareText={share ? `Bonjour ${data.c.full_name.split(' ')[0]}, voici votre fiche de mesures « ${share.name} » prise le ${dateFr(share.m.taken_at)}.\n${workshop?.name ?? ''}` : ''} />
      <Sheet open={!!toDel} onClose={() => setToDel(null)} title="Supprimer cette prise ?">
        {toDel && <div className="flex flex-col gap-4">
          <p className="text-sm text-muted">La prise du {dateFr(toDel.m.taken_at)} de la fiche « {toDel.name} » ({toDel.items.length} mesure{toDel.items.length > 1 ? 's' : ''}) sera effacée définitivement. Les autres prises restent.</p>
          <Button variant="danger" loading={busy} onClick={delPrise}><Trash2 className="h-4 w-4" />Supprimer définitivement</Button>
        </div>}
      </Sheet>
      <Notice tone="warn">Ces mesures sont visibles uniquement par votre atelier et par le client dans son espace.</Notice>
      {group.length > 1 && (
        <Section title={`Historique · ${f.name}`}>
          <List>{group.slice(1).map((x) => <Row key={x.m.id} title={`Prise du ${dateFr(x.m.taken_at)}${x.m.created_by_name ? ` · par ${x.m.created_by_name}` : ''}`} subtitle={x.items.slice(0, 4).map((it) => `${it.l.replace('Tour de ', '').replace('Longueur ', 'L. ')} ${it.v}`).join(' · ')}
            right={canWrite ? <button type="button" aria-label="Supprimer cette prise" onClick={() => setToDel(x)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button> : undefined} />)}</List>
        </Section>
      )}
    </div>
  );
}
