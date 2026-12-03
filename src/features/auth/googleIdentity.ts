/**
 * Google Identity Services (One Tap + "Sign in with Google" button), loaded on demand.
 * The browser only receives an ID token; GuestHub verifies it (never trust it client-side).
 * @see https://developers.google.com/identity/gsi/web/reference/js-reference
 */

export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';
export const isGoogleSignInConfigured = GOOGLE_CLIENT_ID.trim() !== '';

const GSI_SRC = 'https://accounts.google.com/gsi/client';

interface GsiCredentialResponse {
  credential: string;
}

export interface GsiButtonOptions {
  type?: 'standard' | 'icon';
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  logo_alignment?: 'left' | 'center';
  width?: number;
  locale?: string;
}

interface GsiId {
  initialize(config: {
    client_id: string;
    callback: (response: GsiCredentialResponse) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
    context?: 'signin' | 'signup' | 'use';
    ux_mode?: 'popup' | 'redirect';
    itp_support?: boolean;
    use_fedcm_for_prompt?: boolean;
  }): void;
  prompt(): void;
  cancel(): void;
  renderButton(parent: HTMLElement, options: GsiButtonOptions): void;
  disableAutoSelect(): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GsiId } };
  }
}

let scriptPromise: Promise<GsiId> | null = null;
let initialized = false;
let credentialHandler: ((credential: string) => void) | null = null;

function loadScript(): Promise<GsiId> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  scriptPromise ??= new Promise<GsiId>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GSI_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () =>
      window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error('Google indisponible'));
    script.onerror = () => {
      scriptPromise = null;
      script.remove();
      reject(new Error('Impossible de charger Google.'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Where ID tokens go (One Tap and the button share one GIS configuration). */
export function setGoogleCredentialHandler(handler: ((credential: string) => void) | null) {
  credentialHandler = handler;
}

/** Loads GIS and initializes it once for the whole app. */
export async function getGoogleIdentity(): Promise<GsiId> {
  const id = await loadScript();
  if (!initialized) {
    id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: ({ credential }) => credentialHandler?.(credential),
      auto_select: false,
      cancel_on_tap_outside: true,
      context: 'signin',
      ux_mode: 'popup',
      itp_support: true,
      use_fedcm_for_prompt: true,
    });
    initialized = true;
  }
  return id;
}

/** After logout: Google must not silently sign the visitor back in. */
export function disableGoogleAutoSelect() {
  window.google?.accounts?.id?.disableAutoSelect();
}
