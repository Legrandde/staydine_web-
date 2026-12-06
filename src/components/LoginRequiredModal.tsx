import { CalendarCheck, Check, X } from 'lucide-react';
import { useEffect } from 'react';
import { Button } from './ui';

const BENEFITS = [
  'Votre Pass QR et toutes vos réservations au même endroit',
  'Le tarif membre appliqué automatiquement sur les séjours',
  'Paiement, modification et annulation suivis en temps réel',
];

/**
 * Shown when a guest tries to book without a session (instead of an inline error).
 * 60-30-10: espresso header, linen/white body, a single gold call-to-action.
 */
export function LoginRequiredModal({
  onLogin,
  onRegister,
  onClose,
}: {
  onLogin: () => void;
  onRegister: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-backdrop/50 p-5" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-required-title"
        className="w-full max-w-[420px] overflow-hidden rounded border border-line bg-surface shadow-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative bg-espresso px-6 pt-7 pb-6 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-3 right-3 grid size-8 place-items-center rounded text-linen/80 hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
          <span className="grid size-11 place-items-center rounded bg-accent text-ink">
            <CalendarCheck size={22} />
          </span>
          <h2 id="login-required-title" className="mt-4 text-xl font-bold">
            Connectez-vous pour réserver
          </h2>
          <p className="mt-1.5 text-sm text-linen/80">
            Votre réservation est liée à votre compte Staydine. Cela ne prend qu’une minute.
          </p>
        </div>

        <div className="px-6 pt-5 pb-6">
          <ul className="space-y-2.5">
            {BENEFITS.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5 text-sm text-ink">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded bg-linen text-espresso">
                  <Check size={13} strokeWidth={3} />
                </span>
                {benefit}
              </li>
            ))}
          </ul>

          <div className="mt-6 space-y-2.5">
            <Button block size="lg" onClick={onLogin} autoFocus>
              Se connecter
            </Button>
            <Button block size="lg" variant="outline" onClick={onRegister}>
              Créer un compte
            </Button>
            <Button block variant="ghost" onClick={onClose}>
              Plus tard
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
