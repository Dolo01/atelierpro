import { supabase } from './supabase';

export type PhotoKind = 'modele' | 'tissu';
export interface OrderPhoto { path: string; kind: PhotoKind }
const BUCKET = 'order-photos';

/** La base a-t-elle reçu la mise à jour « fiche + photos des commandes » (migration 0014) ? */
let ready: Promise<boolean> | null = null;
export function extrasReady() {
  ready ??= Promise.resolve(supabase.from('orders').select('measure_fiche, photos').limit(1)).then(({ error }) => !error, () => false);
  return ready;
}

/** Réduit la photo (1400 px max, JPEG) pour qu'elle parte vite même en 3G. */
export async function compress(file: File, max = 1400, quality = 0.8): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * r); c.height = Math.round(img.naturalHeight * r);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('Photo illisible'))), 'image/jpeg', quality));
  } finally { URL.revokeObjectURL(url); }
}

const rid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));

/** Envoie une photo et renvoie son chemin dans le stockage. */
export async function uploadPhoto(workshopId: string, orderId: string, file: File): Promise<string> {
  const blob = await compress(file);
  const path = `${workshopId}/${orderId}/${rid()}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return path;
}

export async function removePhoto(path: string) {
  await supabase.storage.from(BUCKET).remove([path]);
}

/** Liens temporaires (1 h) pour afficher les photos privées. */
export async function photoUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
  const out: Record<string, string> = {};
  (data ?? []).forEach((d) => { if (d.path && d.signedUrl) out[d.path] = d.signedUrl; });
  return out;
}
