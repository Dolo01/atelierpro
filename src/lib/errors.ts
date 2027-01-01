import { supabase } from './supabase';

declare const __BUILD__: string;
const sent = new Set<string>();
let count = 0;

/** Envoie une erreur au journal (lu par le superadmin). Silencieux, limité à 8 par session, sans doublon. */
export function reportError(err: unknown, where = '') {
  try {
    const e = err instanceof Error ? err : new Error(typeof err === 'string' ? err : JSON.stringify(err));
    const message = `${where ? where + ' : ' : ''}${e.message || 'Erreur inconnue'}`.slice(0, 500);
    if (sent.has(message) || count >= 8) return;
    // Bruit sans intérêt (réseau coupé, extension du navigateur, annulation)
    if (/Failed to fetch|NetworkError|Load failed|AbortError|ResizeObserver loop/i.test(message)) return;
    sent.add(message); count++;
    void supabase.from('app_errors').insert({
      message,
      detail: (e.stack ?? '').slice(0, 4000) || null,
      page: location.pathname.slice(0, 300),
      device: navigator.userAgent.slice(0, 300),
      version: typeof __BUILD__ === 'string' ? __BUILD__ : null
    }).then(() => {}, () => {});
  } catch { /* le journal ne doit jamais casser l'appli */ }
}

export function installErrorReporting() {
  window.addEventListener('error', (ev) => reportError(ev.error ?? ev.message, 'Page'));
  window.addEventListener('unhandledrejection', (ev) => reportError(ev.reason, 'Promesse'));
}
