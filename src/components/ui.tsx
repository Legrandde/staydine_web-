import { X } from 'lucide-react';
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react';
import { cx, scoreLabel } from '../lib/utils';

/* ---------------------------------- Layout ---------------------------------- */

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('mx-auto max-w-[1140px] px-5', className)}>{children}</div>;
}

export function SectionHeader({
  title,
  sub,
  level = 2,
  action,
}: {
  title: ReactNode;
  sub?: ReactNode;
  level?: 1 | 2;
  action?: ReactNode;
}) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
      <div>
        <Heading className="text-[22px] font-extrabold tracking-[-0.02em]">{title}</Heading>
        {sub ? <p className="mt-0.5 text-sm text-ink-secondary">{sub}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function CardGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-[repeat(auto-fill,minmax(310px,1fr))] gap-[18px]">{children}</div>;
}

/* ---------------------------------- Buttons --------------------------------- */

/** primary = 10 % accent, ONE main CTA per view/card, secondary = 30 % espresso, rest = low emphasis. */
type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'linen' | 'white' | 'danger' | 'ghost' | 'inverse';
type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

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

const BUTTON_SIZES: Record<ButtonSize, string> = {
  xs: 'px-3.5 py-2 text-[13px]',
  sm: 'px-4 py-[9px] text-[13px]',
  md: 'px-[18px] py-2.5 text-sm',
  lg: 'px-[18px] py-3 text-sm',
};

const DEFAULT_SIZE: Record<ButtonVariant, ButtonSize> = {
  primary: 'md', secondary: 'md', outline: 'md', white: 'md',
  linen: 'sm', danger: 'sm', ghost: 'xs', inverse: 'xs',
};

export function Button({
  variant = 'primary',
  size,
  block,
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
}) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-55',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size ?? DEFAULT_SIZE[variant]],
        block && 'w-full',
        className
      )}
      {...props}
    />
  );
}

const ICON_TONES = {
  white: 'bg-surface/95 text-ink',
  linen: 'bg-linen text-ink',
  espresso: 'bg-espresso text-white',
};

export function IconButton({
  tone = 'white',
  small,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof ICON_TONES; small?: boolean }) {
  return (
    <button
      type="button"
      className={cx(
        'grid shrink-0 place-items-center rounded-full',
        small ? 'size-[30px]' : 'size-8',
        ICON_TONES[tone],
        className
      )}
      {...props}
    />
  );
}

export function Chip({
  active,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={cx(
        'rounded-md border px-[13px] py-[7px] text-[13px] font-semibold',
        active ? 'border-espresso bg-espresso text-white' : 'border-line bg-surface text-ink-secondary',
        className
      )}
      {...props}
    />
  );
}

export function SlotButton({
  active,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={cx(
        'rounded-md px-[11px] py-1.5 text-xs font-semibold transition-colors hover:bg-espresso hover:text-white',
        active ? 'bg-espresso text-white' : 'bg-linen text-espresso'
      )}
      {...props}
    />
  );
}

/* ------------------------------ Badges & alerts ------------------------------ */

type Tone = 'ok' | 'warning' | 'danger' | 'subtle' | 'outline';

const TONES: Record<Tone, string> = {
  ok: 'bg-success-soft text-success',
  warning: 'bg-accent-soft text-ink',
  danger: 'bg-danger-soft text-danger',
  subtle: 'bg-linen text-ink-secondary',
  outline: 'border border-line bg-surface text-ink-secondary',
};

export function Badge({ tone = 'ok', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-[5px] rounded-md px-[9px] py-1 text-xs font-semibold',
        TONES[tone]
      )}
    >
      {children}
    </span>
  );
}

export function Alert({
  tone = 'ok',
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cx(
        'flex w-full items-center gap-[5px] rounded-lg px-3.5 py-2.5 text-xs font-semibold',
        TONES[tone],
        className
      )}
    >
      {children}
    </div>
  );
}

export function RatingBadge({
  rating,
  count,
  suffix = 'avis',
  className,
}: {
  rating: number;
  count: number;
  suffix?: string;
  className?: string;
}) {
  const { score10, text } = scoreLabel(rating);
  return (
    <div className={cx('flex items-center gap-2 text-xs', className ?? 'mt-1')}>
      <span className="rounded-md rounded-bl-none bg-accent px-1.5 py-[3px] font-bold text-ink">
        {score10}
      </span>
      <span className="font-bold text-ink">{text}</span>
      <span className="text-ink-secondary">
        ({count} {suffix})
      </span>
    </div>
  );
}

/* ----------------------------------- Forms ---------------------------------- */

const FIELD =
  'w-full rounded-md border border-line bg-surface px-[13px] py-2.5 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft';

/** Labelled form row. `group` renders a plain container (for chip/slot pickers). */
export function Field({ label, group, children }: { label: string; group?: boolean; children: ReactNode }) {
  const Tag = group ? 'div' : 'label';
  return (
    <Tag className="mb-3.5 flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold text-ink-secondary">{label}</span>
      {children}
    </Tag>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(FIELD, className)} {...props} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx(FIELD, className)} {...props} />;
}

/* ----------------------------------- Modal ---------------------------------- */

export function Modal({
  title,
  subtitle,
  onClose,
  className,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-backdrop/50 p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={cx(
          'no-scrollbar max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-line bg-surface p-6 shadow-modal',
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-[18px] flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">{title}</h2>
            {subtitle ? <p className="text-[13px] text-ink-secondary">{subtitle}</p> : null}
          </div>
          <IconButton onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </IconButton>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmModal({
  title,
  message,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}: {
  title: ReactNode;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal title={title} onClose={onCancel} className="max-w-[440px]">
      <div className="whitespace-pre-line text-sm leading-relaxed text-ink-secondary">{message}</div>
      <div className="mt-6 flex flex-wrap justify-end gap-2.5">
        <Button variant="linen" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </Button>
        <Button variant={tone} onClick={onConfirm} disabled={busy}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

/* ------------------------------ Brand Logo ------------------------------ */

/** Bespoke Staydine hospitality emblem (hotel archway + dining cloche + golden finial). */
export function StaydineLogo({
  size = 32,
  inverted = false,
}: {
  size?: number;
  inverted?: boolean;
}) {
  const bg = inverted ? '#F4F1EE' : '#362B28';
  const stroke = inverted ? '#362B28' : '#F4F1EE';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill={bg} />
      <circle cx="20" cy="10.5" r="2.2" fill="#F2B705" />
      <path
        d="M10 26.5C10 19.8 14.48 14.5 20 14.5C25.52 14.5 30 19.8 30 26.5"
        stroke={stroke}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M15.2 26.5V22.2C15.2 19.55 17.35 17.4 20 17.4C22.65 17.4 24.8 19.55 24.8 22.2V26.5"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.5"
      />
      <path d="M8.5 29.5H31.5" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------ Stepper ------------------------------ */

/** Upwork-style clean linear progress stepper (step counter + smooth espresso bar). */
export function Stepper({
  steps,
  current,
}: {
  steps: string[];
  current: number;
}) {
  const safeCurrent = Math.min(Math.max(current, 0), steps.length - 1);
  const pct = Math.round(((safeCurrent + 1) / steps.length) * 100);
  return (
    <div className="mb-6" aria-label="Progression">
      <div className="mb-2 flex items-center justify-between text-xs font-semibold">
        <span className="text-ink-secondary">
          Étape {safeCurrent + 1} sur {steps.length}
        </span>
        <span className="text-ink">{steps[safeCurrent]}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-linen">
        <div
          className="h-full rounded-full bg-espresso transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
