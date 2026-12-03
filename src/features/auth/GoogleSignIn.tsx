import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Alert, Button, Input, Modal } from '../../components/ui';
import { getGoogleIdentity, isGoogleSignInConfigured } from './googleIdentity';
import type { GoogleSignInState } from './useGoogleSignIn';

/** Google One Tap prompt for signed-out visitors (renders nothing itself). */
export function GoogleOneTap({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    if (!enabled || !isGoogleSignInConfigured) return;
    let active = true;
    getGoogleIdentity()
      .then((id) => active && id.prompt())
      .catch(() => undefined); // Blocked by the browser or offline: the button remains available.
    return () => {
      active = false;
      window.google?.accounts?.id?.cancel();
    };
  }, [enabled]);
  return null;
}

/** Official "Continuer avec Google" button (Google's own rendering, required by its branding rules). */
export function GoogleSignInButton() {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    getGoogleIdentity()
      .then((id) => {
        if (!active || !ref.current) return;
        const width = Math.max(200, Math.min(ref.current.offsetWidth || 320, 400));
        id.renderButton(ref.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'center',
          locale: 'fr',
          width,
        });
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  if (failed) {
    return <p className="text-center text-xs text-ink-muted">Connexion Google indisponible pour le moment.</p>;
  }
  return <div ref={ref} className="flex min-h-11 w-full justify-center" />;
}

/** 2FA step after Google, or the error of a failed Google sign-in. */
export function GoogleSignInFeedback({ state }: { state: GoogleSignInState }) {
  const [code, setCode] = useState('');

  if (state.awaitingTotp) {
    const onSubmit = (e: FormEvent) => {
      e.preventDefault();
      state.submitTotp(code.trim());
    };
    return (
      <Modal
        title="Double authentification"
        subtitle="Saisissez le code à 6 chiffres de votre application d’authentification."
        onClose={state.dismiss}
      >
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="123456"
            autoFocus
          />
          {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
          <Button type="submit" block disabled={state.busy || code.trim().length !== 6}>
            {state.busy ? 'Vérification…' : 'Valider'}
          </Button>
        </form>
      </Modal>
    );
  }

  if (!state.error) return null;
  return (
    <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md">
      <Alert tone="danger" className="justify-between shadow-modal">
        <span>{state.error}</span>
        <Button variant="ghost" size="xs" onClick={state.dismiss}>
          Fermer
        </Button>
      </Alert>
    </div>
  );
}
