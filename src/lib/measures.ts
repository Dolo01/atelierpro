import { MEASURES } from './format';
import type { Measurement } from './types';

/** Tenue homme ou femme : chaque fiche de mesures a la sienne. */
export type Genre = 'H' | 'F';

import POINTS from '../data/points_mesures.json';

/** Un point de mesure sur l'avatar : point à toucher et tracé de la ligne (coordonnées en pixels de l'image). */
export interface MeasureDef { k: string; l: string; s: string; icon: string; x: number; y: number; line: number[] }

export interface Body { img: string; w: number; h: number; accent: string; defs: MeasureDef[] }

// Les positions viennent de src/data/points_mesures.json (en % de l'image).
// Clé enregistrée (compatible avec les anciennes fiches), nom complet affiché dans la fenêtre, icône.
const KEYS: Record<string, [string, string, string]> = {
  cou: ['cou', 'Tour de cou', 'cou'],
  epaules: ['epaules', 'Largeur épaules', 'poitrine'],
  poitrine: ['poitrine', 'Tour de poitrine', 'poitrine'],
  sous_poitrine: ['sous_poitrine', 'Sous-poitrine', 'taille'],
  bras: ['bras', 'Tour de bras', 'bras'],
  taille: ['taille', 'Tour de taille', 'taille'],
  hanches: ['hanches', 'Tour de hanches', 'hanches'],
  longueur_bras: ['manche', 'Longueur de bras', 'bras'],
  poignet: ['poignet', 'Tour de poignet', 'ruban'],
  longueur_pantalon: ['pantalon', 'Longueur de pantalon', 'pantalon'],
  entrejambe: ['entrejambe', 'Entrejambe', 'pantalon'],
  longueur_robe: ['longueur', 'Longueur de robe', 'robe']
};
type Src = { image: string; largeur: number; hauteur: number; mesures: { id: string; nom: string; points: { x: number; y: number }[] }[] };
function body(src: Src, accent: string): Body {
  const w = src.largeur, h = src.hauteur;
  return {
    img: `/avatars/${src.image}`, w, h, accent,
    defs: src.mesures.map((m) => {
      const [k, l, icon] = KEYS[m.id] ?? [m.id, m.nom, 'ruban'];
      const pts = m.points.map((p) => [(p.x * w) / 100, (p.y * h) / 100]);
      const mid = pts[Math.floor(pts.length / 2)];
      return { k, l, s: m.nom, icon, x: mid[0], y: mid[1], line: pts.flat() };
    })
  };
}
export const BODIES: Record<Genre, Body> = {
  H: body(POINTS.homme as Src, '#2F80FF'),
  F: body(POINTS.femme as Src, '#A855F7')
};

/** Noms proposés pour une nouvelle fiche. */
export const FICHE_SUGGEST: Record<Genre, string[]> = {
  H: ['Boubou', 'Pantalon', 'Chemise', 'Grand boubou', 'Costume', 'Tunique'],
  F: ['Robe', 'Pagne', 'Camisole', 'Ensemble', 'Grand boubou', 'Taille basse']
};

export const DEFAULT_FICHE = 'Mesures générales';
const LIBRE = 'libre:';

export interface Item { k: string; l: string; v: number; libre?: boolean }
export interface Fiche { name: string; genre: Genre | null; items: Item[]; m: Measurement }

/** Lit une prise de mesures : nom de la fiche, tenue homme/femme, mesures (libres comprises). */
export function readFiche(m: Measurement): Fiche {
  const vals = m.values as Record<string, unknown>;
  const genre = vals._genre === 'H' || vals._genre === 'F' ? vals._genre : null;
  const name = typeof vals._fiche === 'string' && vals._fiche.trim() ? vals._fiche.trim() : DEFAULT_FICHE;
  const known = new Map<string, string>(MEASURES);
  (genre ? BODIES[genre].defs : [...BODIES.H.defs, ...BODIES.F.defs]).forEach((d) => { if (!known.has(d.k) || genre) known.set(d.k, d.l); });
  const order = genre ? BODIES[genre].defs.map((d) => d.k) : MEASURES.map(([k]) => k);
  const items: Item[] = [];
  const num = (x: unknown) => (typeof x === 'number' && isFinite(x) ? x : null);
  order.forEach((k) => { const v = num(vals[k]); if (v != null) items.push({ k, l: known.get(k) ?? k, v }); });
  Object.keys(vals).forEach((k) => {
    if (k.startsWith('_') || order.includes(k)) return;
    const v = num(vals[k]); if (v == null) return;
    if (k.startsWith(LIBRE)) items.push({ k, l: k.slice(LIBRE.length), v, libre: true });
    else items.push({ k, l: known.get(k) ?? k, v });
  });
  return { name, genre, items, m };
}

export const libreKey = (label: string) => LIBRE + label.trim();

/** Regroupe l'historique (le plus récent d'abord) par nom de fiche. */
export function groupFiches(list: Measurement[]) {
  const map = new Map<string, Fiche[]>();
  const seen = new Set<string>();
  list.forEach((m) => {
    // Une prise enregistrée mesure par mesure = plusieurs lignes : on ne garde que la plus récente
    const prise = (m.values as Record<string, unknown>)._prise;
    if (typeof prise === 'string') { if (seen.has(prise)) return; seen.add(prise); }
    const f = readFiche(m); const key = f.name.toLowerCase(); map.set(key, [...(map.get(key) ?? []), f]);
  });
  return [...map.values()]; // chaque groupe : [dernière prise, prises précédentes…]
}

export const genreLabel = (g: Genre | null) => (g === 'H' ? 'Homme' : g === 'F' ? 'Femme' : '');
