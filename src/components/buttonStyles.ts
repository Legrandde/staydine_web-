import { cx } from '../lib/utils';

/** primary = 10 % accent, ONE main CTA per view/card, secondary = 30 % espresso, rest = low emphasis. */
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'linen' | 'white' | 'danger' | 'ghost' | 'inverse';
const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent font-bold text-ink hover:bg-accent-hover',
  secondary: 'bg-espresso font-semibold text-white hover:bg-espresso-hover',
  outline: 'border border-espresso font-semibold text-espresso hover:bg-linen',
  linen: 'bg-linen font-semibold text-ink hover:bg-linen-hover',
  white: 'bg-surface font-bold text-espresso hover:bg-linen',
  danger: 'bg-danger-soft font-semibold text-danger',
  ghost: 'font-semibold text-ink-secondary hover:bg-linen hover:text-ink',
  inverse: 'font-semibold text-linen/80 hover:bg-white/10 hover:text-white',
};

/** One padding for every button of the site (client rule): never override it per call site. */
const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded px-5 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-55';

/** Button classes, also for links that must look like a button (<Link className={buttonClass('secondary')}>). */
export function buttonClass(variant: ButtonVariant = 'primary', block = false, className?: string) {
  return cx(BUTTON_BASE, BUTTON_VARIANTS[variant], block && 'w-full', className);
}
