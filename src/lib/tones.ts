/** Couleurs d'accent par rubrique : couleur pleine (fg), reflet du relief 3D (light) et version claire (bg). */
export const TONES = {
  blue: { light: '#60A5FA', fg: '#2563EB', bg: '#DBEAFE', text: '#1E40AF' },
  green: { light: '#4ADE80', fg: '#16A34A', bg: '#DCFCE7', text: '#166534' },
  violet: { light: '#A78BFA', fg: '#7C3AED', bg: '#EDE9FE', text: '#5B21B6' },
  orange: { light: '#FDBA74', fg: '#EA580C', bg: '#FFEDD5', text: '#9A3412' },
  pink: { light: '#F472B6', fg: '#DB2777', bg: '#FCE7F3', text: '#9D174D' },
  amber: { light: '#FCD34D', fg: '#D97706', bg: '#FEF3C7', text: '#92400E' },
  teal: { light: '#2DD4BF', fg: '#0D9488', bg: '#CCFBF1', text: '#115E59' },
  indigo: { light: '#818CF8', fg: '#4F46E5', bg: '#E0E7FF', text: '#3730A3' },
  gold: { light: '#FACC15', fg: '#A16207', bg: '#FEF9C3', text: '#854D0E' },
  slate: { light: '#94A3B8', fg: '#475569', bg: '#F1F5F9', text: '#334155' }
} as const;
export type Tone = keyof typeof TONES;

/** Couleur de chaque étape de fabrication (Mesures → Livré). */
export const STEP_TONES: Tone[] = ['teal', 'blue', 'violet', 'amber', 'green', 'slate'];

/** Couleurs des avatars, choisies d'après le nom pour rester stables. */
const AVATAR: Tone[] = ['blue', 'pink', 'green', 'violet', 'orange', 'teal', 'indigo', 'amber'];
export function avatarTone(name: string): Tone {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR[h % AVATAR.length];
}

/** Dégradé et ombres d'une pastille en relief (style 3D). */
export function tile3d(t: Tone): React.CSSProperties {
  const c = TONES[t];
  return {
    background: `linear-gradient(145deg, ${c.light}, ${c.fg})`, color: '#FFFFFF',
    boxShadow: `inset 0 2px 0 rgba(255,255,255,.5), inset 0 -4px 0 rgba(0,0,0,.18), 0 10px 16px -9px ${c.fg}`
  };
}
