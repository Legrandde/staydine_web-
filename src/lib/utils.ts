/** Joins truthy class names. */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function formatFCFA(amount: number): string {
  return `${Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
}

/** Booking.com-style score on 10 with its French label. */
export function scoreLabel(rating5: number): { score10: string; text: string } {
  const score10 = (rating5 * 2).toFixed(1).replace('.', ',');
  if (rating5 >= 4.8) return { score10, text: 'Exceptionnel' };
  if (rating5 >= 4.5) return { score10, text: 'Fabuleux' };
  return { score10, text: 'Très bien' };
}

export const MEMBER_DISCOUNT = 0.15;

export function memberPrice(price: number): number {
  return Math.round(price * (1 - MEMBER_DISCOUNT));
}

export function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  } catch {
    // Storage unavailable (private mode): the app keeps working in memory.
  }
}

/** Reads a design token (e.g. `ink` → `--color-ink`) from the `@theme` block, for non-CSS APIs. */
export function themeColor(token: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--color-${token}`).trim();
  return value || undefined;
}
