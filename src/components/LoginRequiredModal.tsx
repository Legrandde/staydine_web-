import { CalendarCheck, Check, X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './ui';

const BENEFITS = [
  'Votre Pass QR et toutes vos réservations au même endroit',
  'Le tarif membre appliqué automatiquement',
  'Paiement et annulation suivis en temps réel',
];

/**
 * Shown when a guest tries to book without a session (instead of an inline error).
 * Rendered in <body> through a portal: a `fixed` element inside a sticky / transformed
 * column would otherwise be positioned against that column and slide under the header.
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
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-ink/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-required-title"
        className="relative my-auto w-full max-w-[400px] rounded border border-line bg-surface p-6 shadow-modal motion-safe:animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute top-3 right-3 grid size-9 place-items-center rounded text-ink-muted hover:bg-linen hover:text-ink"
        >
          <X size={18} />
        </button>

        <span className="grid size-11 place-items-center rounded bg-accent text-ink">
          <CalendarCheck size={22} />
        </span>
        <h2 id="login-required-title" className="mt-4 text-lg font-bold text-ink">
          Connectez-vous pour réserver
        </h2>
        <p className="mt-1 text-sm text-ink-secondary">
          Votre réservation est liée à votre compte Staydine. Cela ne prend qu’une minute.
        </p>

        <ul className="mt-5 space-y-2 rounded border border-line bg-canvas p-3.5">
          {BENEFITS.map((benefit) => (
            <li key={benefit} className="flex items-start gap-2.5 text-[13px] text-ink">
              <Check size={15} strokeWidth={3} className="mt-0.5 shrink-0 text-success" />
              {benefit}
            </li>
          ))}
        </ul>

        <div className="mt-5 space-y-2">
          <Button block onClick={onLogin} autoFocus>
            Se connecter
          </Button>
          <Button block variant="outline" onClick={onRegister}>
            Créer un compte
          </Button>
          <Button block variant="ghost" onClick={onClose}>
            Plus tard
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
