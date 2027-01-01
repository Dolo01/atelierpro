import { Component, type ReactNode } from 'react';
import { reportError } from '../lib/errors';

/** Si un écran plante : l'erreur part au journal et l'utilisateur voit un message simple au lieu d'une page blanche. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    const e = new Error(error.message); e.stack = `${error.stack ?? ''}\n${info.componentStack ?? ''}`;
    reportError(e, 'Écran');
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid min-h-[60vh] place-items-center p-6 text-center">
        <div className="max-w-sm">
          <div className="text-lg font-extrabold">Oups, cet écran a eu un problème.</div>
          <p className="mt-2 text-sm text-muted">L'équipe Neka Atelier a été prévenue automatiquement. Rechargez la page pour continuer.</p>
          <button type="button" onClick={() => location.reload()} className="press mt-4 rounded-xl bg-brand-600 px-5 py-2.5 font-bold text-white">Recharger</button>
        </div>
      </div>
    );
  }
}
