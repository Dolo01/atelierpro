import { useState } from 'react';
import { PartyPopper } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { Button } from './ui';

/**
 * Message d'accueil affiché une fois par compte et par téléphone :
 *  - en janvier 2027 : « Bonne année 2027 » (avec confettis) ;
 *  - le reste du temps, pour un compte créé il y a moins de 7 jours : « Bienvenue sur Neka Atelier ».
 */
const NEW_YEAR_END = new Date('2027-02-01T00:00:00Z');
const COLORS = ['#2563EB', '#F59E0B', '#16A34A', '#DB2777', '#7C3AED', '#F97316'];

function seen(key: string) { try { return localStorage.getItem(key) === '1'; } catch { return false; } }
function markSeen(key: string) { try { localStorage.setItem(key, '1'); } catch { /* ignoré */ } }

export function Welcome() {
  const { profile, workshop } = useAuth();
  const now = new Date();
  const newYear = now < NEW_YEAR_END && now.getFullYear() === 2027;
  const created = profile?.created_at ? new Date(profile.created_at) : null;
  const isNew = !!created && now.getTime() - created.getTime() < 7 * 86400000;
  const kind = newYear ? 'ny2027' : isNew ? 'welcome' : null;
  const key = `ap-welcome-${kind}-${profile?.id}`;
  const [open, setOpen] = useState(() => !!kind && !!profile && !seen(key));
  if (!open || !kind || !profile) return null;

  const first = profile.full_name?.split(' ')[0] || '';
  const close = () => { markSeen(key); setOpen(false); };
  const isTailor = profile.role === 'tailor_owner' || profile.role === 'tailor_staff';
  const wish = profile.role === 'superadmin'
    ? 'Que 2027 apporte des centaines de nouveaux ateliers sur Neka Atelier.'
    : isTailor
      ? `Toute l'équipe Neka Atelier souhaite à ${workshop?.name ?? 'votre atelier'} une belle année : des commandes en nombre, des clients fidèles et des paiements à l'heure.`
      : 'Toute l\'équipe Neka Atelier vous souhaite une belle année 2027, avec de magnifiques tenues.';

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="welcome-title" className="fixed inset-0 z-[70] grid place-items-center bg-ink/50 p-4" onClick={close}>
      {kind === 'ny2027' && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
          {Array.from({ length: 36 }, (_, i) => (
            <span key={i} className="confetti" style={{ left: `${(i * 137) % 100}%`, background: COLORS[i % COLORS.length], animationDelay: `${(i % 12) * 0.25}s`, animationDuration: `${3 + (i % 5) * 0.6}s`, width: 6 + (i % 3) * 3, height: 10 + (i % 4) * 3 }} />
          ))}
        </div>
      )}
      <div className="rise relative w-full max-w-sm overflow-hidden rounded-3xl bg-white text-center shadow-[0_30px_60px_-20px_rgba(15,23,42,0.6)]" onClick={(e) => e.stopPropagation()}>
        <div className="relative bg-gradient-to-br from-brand-600 via-brand-700 to-[#1E3A8A] px-6 pb-8 pt-7 text-white">
          <img src="/logo.png" alt="Neka Atelier" className="bob mx-auto h-24 w-24 drop-shadow-[0_16px_18px_rgba(0,0,0,0.45)]" />
          {kind === 'ny2027' ? (
            <>
              <div className="mt-4 text-xs font-extrabold uppercase tracking-[0.2em] text-amber-200">Bonne année</div>
              <div id="welcome-title" className="text-6xl font-extrabold tracking-tight" style={{ background: 'linear-gradient(180deg,#FDE68A,#F59E0B)', WebkitBackgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 4px 0 rgba(0,0,0,.25))' }}>2027</div>
            </>
          ) : (
            <div id="welcome-title" className="mt-4 text-2xl font-extrabold">Bienvenue sur Neka Atelier</div>
          )}
        </div>
        <div className="flex flex-col gap-4 px-6 pb-6 pt-5">
          <p className="text-base font-bold">{first ? `${first}, ` : ''}{kind === 'ny2027' ? 'bonne et heureuse année !' : 'ravi de vous compter parmi nous !'}</p>
          <p className="-mt-2 text-sm text-muted">{kind === 'ny2027' ? wish : isTailor ? 'Ajoutez vos clients, prenez leurs mesures et suivez chaque commande, du devis à la livraison.' : 'Suivez ici vos commandes, vos devis, vos paiements et vos mesures.'}</p>
          <Button onClick={close} autoFocus><PartyPopper className="h-4 w-4" />{kind === 'ny2027' ? 'Merci, on démarre 2027 !' : 'C\'est parti'}</Button>
        </div>
      </div>
    </div>
  );
}
