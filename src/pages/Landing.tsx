import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, Check, ClipboardList, MessageCircle, Receipt, Ruler, ShieldCheck, Smartphone, Sparkles, Users, WifiOff, Wallet } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { tile3d, type Tone } from '../lib/tones';

interface PublicPlan { name: string; price: number; max_staff: number; max_clients: number | null; perks: string[] }
const fcfa = (n: number) => new Intl.NumberFormat('fr-FR').format(n).replace(/\u202f|\u00a0/g, ' ') + ' FCFA';
const reduce = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Bloc en relief qui suit la souris (ordinateur). Au doigt, il reste immobile. */
function Tilt3D({ children, className = '', max = 10, style }: { children: ReactNode; className?: string; max?: number; style?: CSSProperties }) {
  const [r, setR] = useState({ x: 0, y: 0 });
  return (
    <div className={className} style={{ perspective: '1400px', ...style }}
      onPointerMove={(e) => { if (e.pointerType !== 'mouse' || reduce()) return; const b = e.currentTarget.getBoundingClientRect(); setR({ x: ((e.clientX - b.left) / b.width - 0.5) * 2, y: ((e.clientY - b.top) / b.height - 0.5) * 2 }); }}
      onPointerLeave={() => setR({ x: 0, y: 0 })}>
      <div className="h-full w-full transition-transform duration-300 ease-out [transform-style:preserve-3d]" style={{ transform: `rotateY(${r.x * max}deg) rotateX(${-r.y * max}deg)` }}>{children}</div>
    </div>
  );
}

/** Apparition douce quand le bloc entre à l'écran (une seule fois). */
function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (reduce() || !('IntersectionObserver' in window)) { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.15 });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`${className} transition-all duration-700 ease-out ${on ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

/** Petite carte en verre posée sur l'image (exemples d'écrans de l'appli). */
function Chip({ className, tone, icon, title, sub }: { className: string; tone: Tone; icon: ReactNode; title: string; sub: string }) {
  return (
    <div className={`lp-float absolute flex items-center gap-2.5 rounded-2xl border border-white/70 bg-white/80 px-3 py-2.5 shadow-[0_20px_40px_-18px_rgba(76,29,149,0.55)] backdrop-blur-md ${className}`} style={{ transform: 'translateZ(60px)' }}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={tile3d(tone)}>{icon}</span>
      <span className="leading-tight"><span className="block text-[13px] font-extrabold text-slate-900">{title}</span><span className="block text-[11px] font-semibold text-slate-500">{sub}</span></span>
    </div>
  );
}

const FEATURES: { tone: Tone; icon: ReactNode; title: string; text: string }[] = [
  { tone: 'violet', icon: <Ruler className="h-6 w-6" />, title: 'Mesures sur avatar', text: 'Homme ou femme : touchez la poitrine, la taille, la manche… et tapez la valeur. Une fiche par tenue : Boubou, Robe, Pantalon.' },
  { tone: 'blue', icon: <ClipboardList className="h-6 w-6" />, title: 'Commandes suivies', text: 'Chaque commande avance étape par étape, de la coupe à la livraison, avec la photo du modèle et du tissu.' },
  { tone: 'green', icon: <Wallet className="h-6 w-6" />, title: 'Paiements et reste à payer', text: 'Avances, soldes, encaissé du mois : vous savez toujours qui vous doit combien.' },
  { tone: 'amber', icon: <Receipt className="h-6 w-6" />, title: 'Reçus et devis', text: 'Un reçu ou un devis propre en un clic, à envoyer sur WhatsApp ou à télécharger en PDF.' },
  { tone: 'pink', icon: <MessageCircle className="h-6 w-6" />, title: 'Messages WhatsApp prêts', text: '« Votre tenue est prête », rappel du reste à payer, rappel d\'essayage : le message est déjà écrit.' },
  { tone: 'teal', icon: <Users className="h-6 w-6" />, title: 'Vos employés', text: 'Chacun a son compte, et vous voyez qui a pris quelle mesure et qui a encaissé quoi.' }
];

export default function Landing() {
  const [pricing, setPricing] = useState<{ trial_days: number; plans: PublicPlan[] } | null>(null);
  useEffect(() => {
    supabase.rpc('public_pricing').then(({ data, error }) => { if (!error && data) setPricing(data as { trial_days: number; plans: PublicPlan[] }); }, () => {});
    document.title = 'Neka Atelier · L\'application des ateliers de couture';
  }, []);
  const trial = pricing?.trial_days;
  const trialText = trial ? `${trial} jours d'essai gratuit` : 'Essai gratuit';

  return (
    <div className="lp min-h-screen overflow-x-clip bg-[#FFF9EE] text-slate-900">
      {/* Barre du haut */}
      <header className="sticky top-0 z-30 border-b border-amber-900/5 bg-[#FFF9EE]/85 backdrop-blur-lg" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 md:px-6">
          <img src="/logo.png" alt="" className="h-10 w-10 rounded-xl shadow-[0_8px_16px_-8px_rgba(30,58,138,0.8)]" />
          <span className="text-lg font-extrabold tracking-tight">Neka Atelier</span>
          <Link to="/connexion" className="ml-auto rounded-xl px-3 py-2 text-sm font-bold text-slate-700 hover:bg-white">Se connecter</Link>
          <Link to="/inscription" className="press hidden rounded-xl bg-gradient-to-b from-[#8B5CF6] to-[#6D28D9] px-4 py-2 text-sm font-bold text-white shadow-[inset_0_-3px_0_rgba(0,0,0,0.2),0_10px_18px_-10px_rgba(109,40,217,0.9)] sm:block">Essai gratuit</Link>
        </div>
      </header>

      {/* Haut de page */}
      <section className="relative">
        <div aria-hidden className="pointer-events-none absolute -right-40 -top-24 h-[560px] w-[560px] rounded-full bg-[radial-gradient(closest-side,#FCD34D,rgba(252,211,77,0))] opacity-70" />
        <div aria-hidden className="pointer-events-none absolute -left-40 top-72 h-[420px] w-[420px] rounded-full bg-[radial-gradient(closest-side,#C4B5FD,rgba(196,181,253,0))] opacity-60" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-8 md:grid-cols-[1.05fr_1fr] md:px-6 md:pb-24 md:pt-16">
          <div className="text-center md:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-white/70 px-3 py-1 text-xs font-bold text-violet-700"><Sparkles className="h-3.5 w-3.5" />Fait au Mali, pour les ateliers d'Afrique</span>
            <h1 className="mt-4 text-[2.35rem] font-extrabold leading-[1.05] tracking-tight md:text-6xl">
              Votre atelier de couture,<br />
              <span className="bg-gradient-to-r from-[#6D28D9] via-[#A855F7] to-[#D97706] bg-clip-text text-transparent">enfin bien rangé.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-[17px] leading-relaxed text-slate-600 md:mx-0">
              Mesures, commandes, paiements et reçus WhatsApp au même endroit, dans votre téléphone. Fini les cahiers perdus et les mesures oubliées.
            </p>
            <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row md:justify-start sm:justify-center">
              <Link to="/inscription" className="press w-full rounded-2xl bg-gradient-to-b from-[#8B5CF6] to-[#6D28D9] px-7 py-4 text-center text-[17px] font-extrabold text-white shadow-[inset_0_-4px_0_rgba(0,0,0,0.22),0_18px_30px_-14px_rgba(109,40,217,0.95)] sm:w-auto">
                Créer mon atelier gratuitement
              </Link>
              <Link to="/connexion" className="press w-full rounded-2xl border border-slate-200 bg-white px-7 py-4 text-center text-[17px] font-bold text-slate-800 shadow-[0_10px_20px_-16px_rgba(15,23,42,0.6)] sm:w-auto">J'ai déjà un compte</Link>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-semibold text-slate-600 md:justify-start">
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-green-600" />{trialText}</span>
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-green-600" />Sans carte bancaire</span>
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-green-600" />Orange Money, Wave, Moov</span>
            </div>
          </div>

          <Tilt3D className="relative mx-auto w-full max-w-[520px]" max={8}>
            <div className="relative [transform-style:preserve-3d]">
              <div className="overflow-hidden rounded-[36px] border-[6px] border-white shadow-[0_50px_80px_-30px_rgba(76,29,149,0.55),0_20px_30px_-20px_rgba(161,98,7,0.5)]">
                <img src="/landing/hero.webp" alt="Un tailleur et une couturière africains prenant des mesures avec Neka Atelier" width={1000} height={1000} className="block aspect-square w-full object-cover" fetchPriority="high" />
              </div>
              <Chip className="-left-2 -top-5 md:-left-10 md:top-[6%]" tone="violet" icon={<Ruler className="h-5 w-5" />} title="Tour de poitrine · 98 cm" sub="Fiche « Robe » enregistrée" />
              <Chip className="-right-3 top-[46%] md:-right-8 [animation-delay:-2s]" tone="green" icon={<MessageCircle className="h-5 w-5" />} title="Commande prête" sub="Message WhatsApp envoyé" />
              <Chip className="bottom-[6%] left-[8%] [animation-delay:-4s]" tone="amber" icon={<Wallet className="h-5 w-5" />} title="Reste à payer" sub="15 000 FCFA · rappel prêt" />
            </div>
          </Tilt3D>
        </div>
      </section>

      {/* L'appli en vrai */}
      <section className="bg-gradient-to-b from-[#1E1B4B] to-[#312E81] py-16 text-white md:py-24">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <Reveal className="text-center">
            <h2 className="text-3xl font-extrabold tracking-tight md:text-5xl">Tout l'atelier dans votre poche</h2>
            <p className="mx-auto mt-3 max-w-2xl text-[17px] text-indigo-100/85">Voici les vrais écrans de Neka Atelier. Vous l'installez comme une application, sans passer par le Play Store ni l'App Store.</p>
          </Reveal>
          <div className="mt-12 flex items-end justify-center gap-3 md:gap-8" style={{ perspective: '1600px' }}>
            {([['accueil', 'Accueil du patron', 'rotateY(22deg) translateZ(-40px)'], ['mesures', 'Mesures sur avatar', 'translateZ(40px)'], ['commande', 'Suivi de commande', 'rotateY(-22deg) translateZ(-40px)']] as const).map(([img, label, tf], i) => (
              <Reveal key={img} delay={i * 120} className={i === 1 ? 'z-10 w-[40%] max-w-[270px]' : 'w-[30%] max-w-[230px]'}>
                <figure style={{ transform: tf }} className="[transform-style:preserve-3d]">
                  <div className="overflow-hidden rounded-[28px] border-[5px] border-[#0B0A24] bg-[#0B0A24] shadow-[0_40px_60px_-24px_rgba(0,0,0,0.75),0_0_0_1px_rgba(255,255,255,0.08)]">
                    <img src={`/landing/${img}.webp`} alt={label} loading="lazy" width={585} height={1266} className="block w-full rounded-[22px]" />
                  </div>
                  <figcaption className="mt-3 text-center text-xs font-bold text-indigo-100/90 md:text-sm">{label}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Fonctionnalités */}
      <section className="py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <Reveal className="text-center">
            <h2 className="text-3xl font-extrabold tracking-tight md:text-5xl">Pensé pour le métier de tailleur</h2>
            <p className="mx-auto mt-3 max-w-2xl text-[17px] text-slate-600">Pas un logiciel de bureau compliqué : chaque écran parle de mesures, de tissus, d'avances et de livraisons.</p>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={(i % 3) * 90}>
                <Tilt3D max={6} className="h-full">
                  <div className="h-full rounded-3xl border border-white bg-white p-6 shadow-[inset_0_1px_0_#fff,0_2px_0_#F1E7D6,0_26px_40px_-30px_rgba(120,53,15,0.45)]">
                    <span className="grid h-14 w-14 place-items-center rounded-2xl" style={{ ...tile3d(f.tone), transform: 'translateZ(30px)' }}>{f.icon}</span>
                    <h3 className="mt-4 text-lg font-extrabold">{f.title}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{f.text}</p>
                  </div>
                </Tilt3D>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-6">
            <div className="grid gap-3 rounded-3xl bg-gradient-to-r from-[#FEF3C7] to-[#EDE9FE] p-5 text-[15px] font-semibold text-slate-700 sm:grid-cols-3">
              <span className="inline-flex items-center gap-2"><BellRing className="h-5 w-5 shrink-0 text-violet-700" />Notifications sur le téléphone, même appli fermée</span>
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-5 w-5 shrink-0 text-violet-700" />Vos clients ne voient que leurs propres commandes</span>
              <span className="inline-flex items-center gap-2"><Users className="h-5 w-5 shrink-0 text-violet-700" />Vos clients ont leur espace : mesures, avancement, reçus</span>
            </div>
          </Reveal>
        </div>
      </section>

      {/* En 3 étapes */}
      <section className="bg-white py-16 md:py-24">
        <div className="mx-auto max-w-5xl px-4 md:px-6">
          <Reveal className="text-center"><h2 className="text-3xl font-extrabold tracking-tight md:text-5xl">Prêt en quelques minutes</h2></Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[['1', 'Créez votre atelier', 'Votre nom, votre numéro : c\'est parti, sans rien payer.'], ['2', 'Ajoutez vos clients', 'Prenez leurs mesures sur l\'avatar, homme ou femme.'], ['3', 'Suivez et encaissez', 'Commandes, avances, reçus et messages WhatsApp en un clic.']].map(([n, t, d], i) => (
              <Reveal key={n} delay={i * 100}>
                <div className="relative h-full rounded-3xl border border-violet-100 bg-gradient-to-b from-white to-violet-50/60 p-6">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl text-xl font-extrabold" style={tile3d(i === 0 ? 'violet' : i === 1 ? 'blue' : 'green')}>{n}</span>
                  <h3 className="mt-4 text-lg font-extrabold">{t}</h3>
                  <p className="mt-1 text-[15px] text-slate-600">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Tarifs (lus en direct dans la base) */}
      {pricing && pricing.plans.length > 0 && (
        <section id="tarifs" className="py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-4 md:px-6">
            <Reveal className="text-center">
              <h2 className="text-3xl font-extrabold tracking-tight md:text-5xl">Des prix d'atelier, pas de grande entreprise</h2>
              <p className="mx-auto mt-3 max-w-2xl text-[17px] text-slate-600">{trial ? `Commencez par ${trial} jours gratuits. ` : ''}Ensuite, vous payez par Orange Money, Wave ou Moov Money.</p>
            </Reveal>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {pricing.plans.map((p, i) => {
                const star = pricing.plans.length >= 3 ? i === 1 : i === pricing.plans.length - 1;
                return (
                  <Reveal key={p.name} delay={i * 100}>
                    <Tilt3D max={5} className="h-full">
                      <div className={`relative flex h-full flex-col rounded-[28px] p-6 ${star ? 'bg-gradient-to-b from-[#7C3AED] to-[#4C1D95] text-white shadow-[0_40px_60px_-30px_rgba(76,29,149,0.9)]' : 'border border-white bg-white shadow-[0_2px_0_#F1E7D6,0_26px_40px_-30px_rgba(120,53,15,0.45)]'}`}>
                        {star && <span className="absolute -top-3 left-6 rounded-full bg-gradient-to-b from-[#FCD34D] to-[#F59E0B] px-3 py-1 text-xs font-extrabold text-amber-950 shadow">Le plus choisi</span>}
                        <div className={`text-sm font-bold ${star ? 'text-violet-200' : 'text-violet-700'}`}>{p.name}</div>
                        <div className="mt-2 text-4xl font-extrabold tracking-tight">{fcfa(p.price)}</div>
                        <div className={`text-sm ${star ? 'text-violet-200' : 'text-slate-500'}`}>par mois</div>
                        <ul className="mt-5 flex flex-1 flex-col gap-2.5 text-[15px]">
                          {p.perks.map((k) => <li key={k} className="flex items-start gap-2"><Check className={`mt-0.5 h-5 w-5 shrink-0 ${star ? 'text-amber-300' : 'text-green-600'}`} />{k}</li>)}
                        </ul>
                        <Link to="/inscription" className={`press mt-6 rounded-2xl py-3.5 text-center font-extrabold ${star ? 'bg-white text-violet-800' : 'bg-gradient-to-b from-[#8B5CF6] to-[#6D28D9] text-white shadow-[inset_0_-3px_0_rgba(0,0,0,0.2)]'}`}>Commencer l'essai</Link>
                      </div>
                    </Tilt3D>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Installer */}
      <section className="pb-16 md:pb-24">
        <div className="mx-auto max-w-5xl px-4 md:px-6">
          <Reveal>
            <div className="grid gap-6 rounded-[32px] bg-white p-6 shadow-[0_2px_0_#F1E7D6,0_30px_50px_-36px_rgba(120,53,15,0.5)] md:grid-cols-[auto_1fr] md:p-10">
              <span className="grid h-16 w-16 place-items-center rounded-2xl" style={tile3d('indigo')}><Smartphone className="h-8 w-8" /></span>
              <div>
                <h2 className="text-2xl font-extrabold md:text-3xl">Installez-la sur votre téléphone</h2>
                <p className="mt-1 text-[15px] text-slate-600">Elle s'ouvre comme une vraie application, avec son icône sur l'écran d'accueil. Elle est légère : pas besoin de libérer de la place.</p>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl bg-[#F8F5FF] p-4 text-[15px]"><div className="font-extrabold">Sur iPhone (Safari)</div><ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-600"><li>Ouvrez le site dans Safari</li><li>Touchez le bouton Partager</li><li>« Sur l'écran d'accueil », puis « Ajouter »</li></ol></div>
                  <div className="rounded-2xl bg-[#F0FDF4] p-4 text-[15px]"><div className="font-extrabold">Sur Android (Chrome)</div><ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-600"><li>Ouvrez le site dans Chrome</li><li>Touchez le menu ⋮ en haut à droite</li><li>« Installer l'application » ou « Ajouter à l'écran d'accueil »</li></ol></div>
                </div>
                <p className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-500"><WifiOff className="h-4 w-4" />L'appli s'ouvre même quand le réseau est faible.</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Dernier appel */}
      <section className="px-4 pb-16 md:px-6 md:pb-24">
        <Reveal>
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[36px] bg-gradient-to-br from-[#6D28D9] via-[#7C3AED] to-[#B45309] px-6 py-12 text-center text-white shadow-[0_50px_80px_-40px_rgba(76,29,149,0.9)] md:py-16">
            <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10" />
            <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-amber-300/20" />
            <h2 className="relative text-3xl font-extrabold tracking-tight md:text-5xl">Votre prochain client mérite<br className="hidden md:block" /> des mesures bien gardées.</h2>
            <p className="relative mx-auto mt-3 max-w-xl text-[17px] text-violet-100">Créez votre atelier maintenant. {trialText}, et vous arrêtez quand vous voulez.</p>
            <Link to="/inscription" className="press relative mt-7 inline-block rounded-2xl bg-white px-8 py-4 text-[17px] font-extrabold text-violet-800 shadow-[inset_0_-4px_0_rgba(0,0,0,0.12),0_20px_30px_-16px_rgba(0,0,0,0.6)]">Créer mon atelier gratuitement</Link>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-amber-900/10 px-4 py-8 text-center text-sm text-slate-500" style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}>
        <div className="flex items-center justify-center gap-2 font-bold text-slate-700"><img src="/logo.png" alt="" className="h-6 w-6 rounded-md" />Neka Atelier</div>
        <div className="mt-1">L'application des ateliers de couture · Fait au Mali · © {new Date().getFullYear()}</div>
        <div className="mt-3 flex justify-center gap-4 font-semibold"><Link to="/connexion" className="hover:text-violet-700">Se connecter</Link><Link to="/inscription" className="hover:text-violet-700">Créer un compte</Link></div>
      </footer>
    </div>
  );
}
