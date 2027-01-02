import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Ruler, X } from 'lucide-react';
import { supabase, errMsg } from '../lib/supabase';
import { useLoad } from '../lib/auth';
import { genreLabel, groupFiches } from '../lib/measures';
import { photoUrls, removePhoto, uploadPhoto, type OrderPhoto, type PhotoKind } from '../lib/photos';
import type { Measurement, Order } from '../lib/types';
import { Card, Select, useScrollLock, useToast } from './ui';
import { FicheTiles } from './BodyMap';

const KINDS: [PhotoKind, string, string][] = [
  ['modele', 'Modèle voulu', 'Photo du modèle (catalogue, capture, tenue d\'exemple)'],
  ['tissu', 'Tissu du client', 'Photo du tissu apporté']
];

/** Photo en grand, par-dessus l'écran. */
function Viewer({ src, onClose }: { src: string; onClose: () => void }) {
  useScrollLock(true);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/90 p-4" onClick={onClose} role="dialog" aria-label="Photo">
      <img src={src} alt="" className="max-h-full max-w-full rounded-2xl object-contain" />
      <button type="button" aria-label="Fermer" onClick={onClose} className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white" style={{ marginTop: 'env(safe-area-inset-top)' }}><X className="h-6 w-6" /></button>
    </div>
  );
}

/** Photos du modèle et du tissu d'une commande. Les photos sont privées : liens temporaires. */
export function OrderPhotos({ order, workshopId, canWrite, onSaved }: { order: Order; workshopId: string; canWrite: boolean; onSaved?: () => void }) {
  const toast = useToast();
  const [photos, setPhotos] = useState<OrderPhoto[]>(order.photos ?? []);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<PhotoKind | null>(null);
  const [view, setView] = useState<string | null>(null);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});
  useEffect(() => { setPhotos(order.photos ?? []); }, [order.photos]);
  useEffect(() => {
    const missing = photos.map((p) => p.path).filter((p) => !urls[p]);
    if (missing.length) photoUrls(missing).then((u) => setUrls((x) => ({ ...x, ...u })));
  }, [photos, urls]);

  const save = async (next: OrderPhoto[]) => {
    const { error } = await supabase.from('orders').update({ photos: next }).eq('id', order.id);
    if (error) throw error;
    setPhotos(next); onSaved?.();
  };
  const add = async (kind: PhotoKind, files: FileList | null) => {
    if (!files?.length) return;
    setBusy(kind);
    try {
      const added: OrderPhoto[] = [];
      for (const f of Array.from(files).slice(0, 6)) added.push({ path: await uploadPhoto(workshopId, order.id, f), kind });
      await save([...photos, ...added]);
      toast(added.length > 1 ? `${added.length} photos ajoutées.` : 'Photo ajoutée.');
    } catch (e) { toast(errMsg(e as Error), 'err'); }
    finally { setBusy(null); const i = inputs.current[kind]; if (i) i.value = ''; }
  };
  const remove = async (p: OrderPhoto) => {
    try { await save(photos.filter((x) => x.path !== p.path)); await removePhoto(p.path); toast('Photo retirée.'); }
    catch (e) { toast(errMsg(e as Error), 'err'); }
  };

  if (!canWrite && !photos.length) return null;
  return (
    <Card>
      <h2 className="mb-3 font-bold">Photos</h2>
      <div className="flex flex-col gap-4">
        {KINDS.map(([kind, label, hint]) => {
          const list = photos.filter((p) => p.kind === kind);
          if (!canWrite && !list.length) return null;
          return (
            <div key={kind}>
              <div className="mb-2 text-sm font-semibold text-slate-700">{label}</div>
              <div className="flex flex-wrap gap-2">
                {list.map((p) => (
                  <div key={p.path} className="relative h-24 w-24 overflow-hidden rounded-2xl bg-canvas shadow-[0_8px_16px_-10px_rgba(15,23,42,0.6)]">
                    {urls[p.path] ? <button type="button" className="h-full w-full" onClick={() => setView(urls[p.path])} aria-label={`Voir la photo (${label})`}><img src={urls[p.path]} alt="" className="h-full w-full object-cover" /></button>
                      : <div className="h-full w-full animate-pulse bg-slate-200" />}
                    {canWrite && <button type="button" aria-label="Retirer la photo" onClick={() => remove(p)} className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-slate-900/60 text-white"><X className="h-4 w-4" /></button>}
                  </div>
                ))}
                {canWrite && (
                  <label className={`press grid h-24 w-24 cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50 text-center text-[11px] font-semibold text-brand-700 ${busy === kind ? 'opacity-60' : ''}`}>
                    <span className="flex flex-col items-center gap-1">{busy === kind ? <span className="h-6 w-6 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" /> : list.length ? <ImagePlus className="h-6 w-6" /> : <Camera className="h-6 w-6" />}{busy === kind ? 'Envoi…' : 'Ajouter'}</span>
                    <input ref={(el) => { inputs.current[kind] = el; }} type="file" accept="image/*" multiple className="sr-only" disabled={!!busy} onChange={(e) => add(kind, e.target.files)} aria-label={hint} />
                  </label>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {view && <Viewer src={view} onClose={() => setView(null)} />}
    </Card>
  );
}

/** Fiche de mesures utilisée pour la commande (ex. « Boubou »), avec ses dernières valeurs. */
export function OrderFiche({ order, canWrite, onSaved }: { order: Order; canWrite: boolean; onSaved?: () => void }) {
  const toast = useToast();
  const [name, setName] = useState(order.measure_fiche ?? '');
  useEffect(() => { setName(order.measure_fiche ?? ''); }, [order.measure_fiche]);
  const { data } = useLoad(async () => {
    const { data: m, error } = await supabase.from('measurements').select('*').eq('client_id', order.client_id).order('taken_at', { ascending: false });
    if (error) throw error;
    return groupFiches(m as Measurement[]);
  }, [order.client_id]);
  const groups = data ?? [];
  const g = groups.find((x) => x[0].name.toLowerCase() === name.toLowerCase());
  const choose = async (v: string) => {
    const before = name; setName(v);
    const { error } = await supabase.from('orders').update({ measure_fiche: v || null }).eq('id', order.id);
    if (error) { setName(before); return toast(errMsg(error), 'err'); }
    toast(v ? `Fiche « ${v} » liée à la commande.` : 'Fiche retirée de la commande.'); onSaved?.();
  };
  if (!canWrite && !g) return null;
  return (
    <Card>
      <div className="mb-3 flex items-center gap-2"><Ruler className="h-5 w-5 text-teal-600" /><h2 className="font-bold">Mesures pour cette commande</h2></div>
      {canWrite && (groups.length
        ? <Select value={g ? g[0].name : ''} onChange={(e) => choose(e.target.value)} aria-label="Fiche de mesures">
            <option value="">Choisir la fiche de mesures…</option>
            {groups.map((x) => <option key={x[0].name} value={x[0].name}>{x[0].name}{x[0].genre ? ` · ${genreLabel(x[0].genre)}` : ''}</option>)}
          </Select>
        : <p className="text-sm text-muted">Ce client n'a pas encore de fiche de mesures. Créez-la depuis sa fiche client, bouton « Mesures ».</p>)}
      {g && (
        <div className="mt-3 flex flex-col gap-2">
          <div className="text-xs text-muted">Dernière prise le {new Date(g[0].m.taken_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}{g[0].m.created_by_name ? ` par ${g[0].m.created_by_name}` : ''}</div>
          <FicheTiles f={g[0]} />
        </div>
      )}
      {canWrite && name && !g && groups.length > 0 && <p className="mt-2 text-sm text-amber-700">La fiche « {name} » n'existe plus pour ce client : choisissez-en une autre.</p>}
    </Card>
  );
}
