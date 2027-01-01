import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Bell, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { initials } from '../lib/format';
import { TONES, tile3d, type Tone } from '../lib/tones';
import { syncPush } from '../lib/push';
import { PushBanner } from '../components/PushPrompt';
import { Welcome } from '../components/Welcome';

export interface NavItem { to: string; label: string; icon: LucideIcon; tone: Tone; end?: boolean }

/** Pastille d'icône : claire au repos, en relief et soulevée quand l'onglet est actif (style 3D). */
function NavTile({ item, active, size, lift }: { item: NavItem; active: boolean; size: number; lift?: boolean }) {
  const t = TONES[item.tone];
  return (
    <span className="tabpop icon3d grid shrink-0 place-items-center"
      style={{ width: size, height: size, borderRadius: size * 0.32,
        ...(active ? { ...tile3d(item.tone), transform: lift ? 'translateY(-7px) scale(1.08)' : undefined } : { background: t.bg, color: t.fg, boxShadow: `inset 0 -3px 0 ${t.bg}, inset 0 -3px 0 rgba(0,0,0,.06)` }) }}>
      <item.icon style={{ width: size * 0.52, height: size * 0.52 }} strokeWidth={2.2} />
    </span>
  );
}

/** Chiffre sur l'icône de l'appli = notifications non lues (iPhone, ordinateur ; point sur Android). */
let lastBadge = -1;
function syncAppBadge(n: number) {
  if (n === lastBadge) return; // rien à faire si le chiffre n'a pas changé
  lastBadge = n;
  try {
    const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    if (n > 0) nav.setAppBadge?.(n)?.catch(() => {}); else nav.clearAppBadge?.()?.catch(() => {});
    // le service worker repart de ce nombre pour les notifications reçues appli fermée
    navigator.serviceWorker?.ready.then((r) => r.active?.postMessage({ type: 'ap-badge', count: n })).catch(() => {});
  } catch { /* non pris en charge */ }
}

/** Coque commune : barre latérale sur ordinateur, barre d'onglets sur téléphone. */
export function Shell({ items, notifPath, subtitle, banner }: { items: NavItem[]; notifPath: string; subtitle: string; banner?: React.ReactNode }) {
  const { profile, session } = useAuth();
  const nav = useNavigate();
  const [unread, setUnread] = useState(0);

  // Ce téléphone a déjà autorisé les notifications : on le rattache au compte connecté
  const uid = session?.user.id;
  useEffect(() => { if (uid) syncPush(); }, [uid]);

  useEffect(() => {
    if (!session) return;
    let alive = true;
    const load = async () => {
      const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null);
      if (!alive) return;
      setUnread(count ?? 0);
      syncAppBadge(count ?? 0);
    };
    load();
    const t = setInterval(load, 30000);
    // recalcul immédiat quand on lit ses notifications ou qu'on revient dans l'appli
    const again = () => { if (document.visibilityState !== 'hidden') load(); };
    window.addEventListener('ap-notifs-read', again);
    document.addEventListener('visibilitychange', again);
    return () => { alive = false; clearInterval(t); window.removeEventListener('ap-notifs-read', again); document.removeEventListener('visibilitychange', again); };
  }, [session]);

  return (
    <div className="min-h-full bg-canvas md:flex">
      {/* Barre latérale (ordinateur) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-white p-4 md:flex">
        <div className="mb-6 flex items-center gap-2.5 px-2"><img src="/logo.png" alt="" className="h-11 w-11 drop-shadow-[0_8px_10px_rgba(29,78,216,0.45)]" /><div><div className="font-extrabold leading-tight">Neka Atelier</div><div className="text-xs text-muted">{subtitle}</div></div></div>
        <nav className="flex flex-col gap-1">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm ${isActive ? 'font-extrabold text-ink' : 'font-semibold text-slate-600 hover:bg-canvas hover:text-ink'}`}
              style={({ isActive }) => (isActive ? { background: TONES[i.tone].bg + '80' } : undefined)}>
              {({ isActive }) => <><NavTile item={i} active={isActive} size={34} />{i.label}</>}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 rounded-xl bg-canvas p-3 text-sm">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white" style={tile3d('blue')}>{initials(profile?.full_name || 'A')}</span>
          <div className="min-w-0"><div className="truncate font-bold">{profile?.full_name || 'Mon compte'}</div><div className="truncate text-xs text-muted">{profile?.phone}</div></div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-white/95 px-4 py-3 backdrop-blur md:px-8" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
          <img src="/logo.png" alt="Neka Atelier" className="h-10 w-10 drop-shadow-[0_8px_10px_rgba(29,78,216,0.45)] md:hidden" />
          <div className="min-w-0 flex-1 truncate text-sm font-bold text-muted">{subtitle}</div>
          <button onClick={() => nav(notifPath)} aria-label={unread ? `Notifications, ${unread} non lues` : 'Notifications'}
            className="press icon3d relative grid h-11 w-11 place-items-center rounded-2xl"
            style={tile3d('orange')}>
            <Bell className={unread > 0 ? 'bell h-5 w-5' : 'h-5 w-5'} strokeWidth={2.2} />
            {unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full border-2 border-white px-1 text-[11px] font-extrabold text-white" style={{ background: '#DC2626' }}>{unread > 9 ? '9+' : unread}</span>}
          </button>
        </header>
        <PushBanner />
        {banner}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-4 md:px-8 md:pb-10 md:pt-6">
          <Outlet />
        </main>
      </div>

      <Welcome />
      {/* Onglets (téléphone) : barre flottante en relief, chaque onglet a sa couleur */}
      <nav className="fixed inset-x-3 z-40 grid rounded-3xl border border-white/60 bg-white/55 px-1 pb-1.5 pt-2 backdrop-blur-xl backdrop-saturate-150 md:hidden"
        style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)`, bottom: 'max(6px, calc(env(safe-area-inset-bottom) - 18px))', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.7), 0 18px 30px -16px rgba(15,23,42,.45)' }}>
        {items.map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end} className="flex flex-col items-center gap-1 text-[11px]">
            {({ isActive }) => <>
              <NavTile item={i} active={isActive} size={36} lift />
              <span className={isActive ? '-mt-1.5 font-extrabold' : 'font-semibold text-slate-600'} style={isActive ? { color: TONES[i.tone].text } : undefined}>{i.label}</span>
            </>}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
