/**
 * Cross-application URLs. The admin back office is a separate application deployed on its own
 * subdomain (e.g. https://admin.staydine.sn); the public site only links to it.
 */
const trimSlash = (url: string) => url.replace(/\/+$/, '');

/** Admin application (`VITE_ADMIN_URL`); empty when not configured (no link shown). */
export const ADMIN_URL = trimSlash(import.meta.env.VITE_ADMIN_URL ?? '');

/** Public site (`VITE_PUBLIC_SITE_URL`), used by the admin application for links back to it. */
export const PUBLIC_SITE_URL = trimSlash(
  import.meta.env.VITE_PUBLIC_SITE_URL || (import.meta.env.DEV ? 'http://localhost:5173' : 'https://staydine.sn')
);
