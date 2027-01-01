import { MEASURES } from './format';
import type { Measurement } from './types';

/** Tenue homme ou femme : chaque fiche de mesures a la sienne. */
export type Genre = 'H' | 'F';

/** Un point de mesure sur l'avatar : position du point et tracé de la ligne (coordonnées de l'image). */
export interface MeasureDef { k: string; l: string; s: string; icon: string; x: number; y: number; line?: number[]; baked?: boolean }

export interface Body { img: string; w: number; h: number; accent: string; defs: MeasureDef[] }

// Les lignes « baked » sont déjà dessinées sur l'image : on n'y ajoute que le point.
export const BODIES: Record<Genre, Body> = {
  H: {
    img: '/avatars/homme.webp', w: 378, h: 1160, accent: '#2F80FF',
    defs: [
      { k: 'cou', l: 'Tour de cou', s: 'Cou', icon: 'cou', x: 190, y: 192, line: [148, 183, 230, 201], baked: true },
      { k: 'epaules', l: 'Largeur épaules', s: 'Épaules', icon: 'poitrine', x: 188, y: 231, line: [74, 222, 302, 240] },
      { k: 'poitrine', l: 'Tour de poitrine', s: 'Poitrine', icon: 'poitrine', x: 190, y: 322, line: [110, 322, 270, 322], baked: true },
      { k: 'bras', l: 'Tour de bras', s: 'Tour de bras', icon: 'bras', x: 309, y: 385, line: [287, 383, 331, 387] },
      { k: 'taille', l: 'Tour de ventre', s: 'Ventre', icon: 'taille', x: 202, y: 452, line: [128, 450, 276, 455], baked: true },
      { k: 'manche', l: 'Longueur manche', s: 'Manche', icon: 'bras', x: 39, y: 400, line: [74, 222, 46, 330, 33, 450, 30, 568], baked: true },
      { k: 'hanches', l: 'Tour de bassin', s: 'Bassin', icon: 'hanches', x: 208, y: 556, line: [123, 553, 293, 558], baked: true },
      { k: 'poignet', l: 'Tour de poignet', s: 'Poignet', icon: 'ruban', x: 347, y: 606, line: [332, 603, 362, 608] },
      { k: 'cuisse', l: 'Tour de cuisse', s: 'Cuisse', icon: 'pantalon', x: 258, y: 660, line: [210, 660, 306, 660] },
      { k: 'pantalon', l: 'Longueur pantalon', s: 'Pantalon', icon: 'pantalon', x: 96, y: 800, line: [123, 553, 104, 700, 88, 880, 68, 1045], baked: true },
      { k: 'longueur', l: 'Longueur boubou', s: 'Boubou', icon: 'bras', x: 360, y: 760, line: [360, 232, 360, 990] },
      { k: 'bas', l: 'Bas du pantalon', s: 'Bas', icon: 'pantalon', x: 246, y: 1040, line: [224, 1040, 268, 1040] }
    ]
  },
  F: {
    img: '/avatars/femme.webp', w: 366, h: 1160, accent: '#A855F7',
    defs: [
      { k: 'cou', l: 'Tour de cou', s: 'Cou', icon: 'cou', x: 186, y: 236, line: [155, 238, 217, 232], baked: true },
      { k: 'epaules', l: 'Largeur épaules', s: 'Épaules', icon: 'poitrine', x: 186, y: 276, line: [100, 284, 272, 265] },
      { k: 'poitrine', l: 'Tour de poitrine', s: 'Poitrine', icon: 'poitrine', x: 137, y: 334, line: [74, 349, 234, 349], baked: true },
      { k: 'bras', l: 'Tour de bras', s: 'Tour de bras', icon: 'bras', x: 82, y: 402, line: [62, 402, 102, 402] },
      { k: 'buste', l: 'Longueur buste', s: 'Buste', icon: 'poitrine', x: 252, y: 392, line: [252, 272, 252, 450] },
      { k: 'sous_poitrine', l: 'Sous-poitrine', s: 'Sous-poitrine', icon: 'taille', x: 205, y: 416, line: [86, 416, 238, 416] },
      { k: 'manche', l: 'Longueur manche', s: 'Manche', icon: 'bras', x: 306, y: 420, line: [272, 265, 300, 400, 328, 586], baked: true },
      { k: 'taille', l: 'Tour de taille', s: 'Taille', icon: 'taille', x: 154, y: 455, line: [92, 458, 215, 452], baked: true },
      { k: 'hanches', l: 'Tour de hanches', s: 'Hanches', icon: 'hanches', x: 154, y: 556, line: [57, 558, 250, 553], baked: true },
      { k: 'poignet', l: 'Tour de poignet', s: 'Poignet', icon: 'ruban', x: 14, y: 592, line: [2, 590, 28, 594] },
      { k: 'cuisse', l: 'Tour de cuisse', s: 'Cuisse', icon: 'pantalon', x: 100, y: 700, line: [48, 700, 152, 700] },
      { k: 'pagne', l: 'Longueur jupe / pagne', s: 'Jupe / pagne', icon: 'hanches', x: 238, y: 800, line: [250, 553, 248, 700, 225, 880, 222, 1045], baked: true },
      { k: 'longueur', l: 'Longueur robe', s: 'Robe', icon: 'robe', x: 356, y: 760, line: [356, 244, 356, 1045] }
    ]
  }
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
