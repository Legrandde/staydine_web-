import { useCallback, useEffect, useRef, useState } from 'react';
import { extractError } from '../../api/client';
import { googleOneTapApi } from '../../api/googleAuth';
import { loginNeedsTotp } from '../../shared/apiContract';
import type { AuthUser } from '../../types';
import { invalidateGoogleNonce, setGoogleCredentialHandler } from './googleIdentity';

export interface GoogleSignInState {
  /** A Google sign-in is waiting for the account's 2FA (TOTP) code. */
  awaitingTotp: boolean;
  busy: boolean;
  error: string;
  submitTotp: (code: string) => void;
  dismiss: () => void;
}

/**
 * Exchanges Google ID tokens (One Tap or button) for a GuestHub session.
 * 2FA accounts get the same `requires_totp` step as the password login.
 */
export function useGoogleSignIn(onSignedIn: (token: string, user: AuthUser) => void): GoogleSignInState {
  const [pendingCredential, setPendingCredential] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const onSignedInRef = useRef(onSignedIn);

  useEffect(() => {
    onSignedInRef.current = onSignedIn;
  }, [onSignedIn]);

  const exchange = useCallback(async (credential: string, totpCode?: string) => {
    setBusy(true);
    setError('');
    try {
      const data = await googleOneTapApi(credential, totpCode);
      if (loginNeedsTotp(data)) {
        setPendingCredential(credential);
        return;
      }
      setPendingCredential(null);
      invalidateGoogleNonce();
      onSignedInRef.current(data.token, data.user);
    } catch (err) {
      setError(extractError(err, 'Connexion avec Google impossible.'));
      // A wrong TOTP code keeps the dialog open; any other failure ends the attempt and the
      // next Google prompt starts over with a fresh server nonce.
      if (!totpCode) {
        setPendingCredential(null);
        invalidateGoogleNonce();
      }
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    setGoogleCredentialHandler((credential) => void exchange(credential));
    return () => setGoogleCredentialHandler(null);
  }, [exchange]);

  return {
    awaitingTotp: pendingCredential !== null,
    busy,
    error,
    submitTotp: (code) => pendingCredential && void exchange(pendingCredential, code),
    dismiss: () => {
      setPendingCredential(null);
      setError('');
    },
  };
}
