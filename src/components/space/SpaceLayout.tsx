import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { availableSpaces, type SpaceConfig } from '../../config/spaces';
import { cx } from '../../lib/utils';
import type { AuthUser } from '../../types';

/** Switch between the spaces this account may open (Client / Pro). */
function SpaceSwitcher({ user, current }: { user: AuthUser | null; current: SpaceConfig['key'] }) {
  const spaces = availableSpaces(user);
  if (spaces.length < 2) return null;
  return (
    <div className="inline-flex rounded bg-linen p-1" role="tablist" aria-label="Changer d’espace">
      {spaces.map((space) =>
        /^https?:\/\//.test(space.home) ? (
          // Separate application (admin back office): plain link to its own origin.
          <a
            key={space.key}
            href={space.home}
            className="rounded px-3 py-1.5 text-[13px] font-semibold text-ink-secondary transition-colors hover:text-ink"
          >
            {space.title}
          </a>
        ) : (
          <NavLink
            key={space.key}
            to={space.home}
            role="tab"
            aria-selected={space.key === current}
            className={cx(
              'rounded px-3 py-1.5 text-[13px] font-semibold transition-colors',
              space.key === current ? 'bg-espresso text-white' : 'text-ink-secondary hover:text-ink'
            )}
          >
            {space.title}
          </NavLink>
        )
      )}
    </div>
  );
}

/**
 * Shell of a personal space: title, space switcher, then a sidebar (≥ lg) or a horizontally
 * scrolling tab bar (< lg) next to the page content.
 */
export function SpaceLayout({ space, user, children }: { space: SpaceConfig; user: AuthUser | null; children: ReactNode }) {
  return (
    <section className="py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">{space.title}</h1>
          <p className="mt-1 text-sm text-ink-secondary">{space.subtitle}</p>
        </div>
        <SpaceSwitcher user={user} current={space.key} />
      </div>

      <div className="lg:grid lg:grid-cols-[220px_1fr] lg:gap-8">
        <nav
          aria-label={space.title}
          className="-mx-5 mb-6 flex gap-1 overflow-x-auto border-b border-line px-5 lg:mx-0 lg:mb-0 lg:flex-col lg:self-start lg:overflow-visible lg:border-b-0 lg:px-0"
        >
          {space.nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cx(
                  'inline-flex shrink-0 items-center gap-2 whitespace-nowrap px-3 py-2.5 text-sm font-semibold transition-colors',
                  'border-b-2 lg:rounded lg:border-b-0',
                  isActive
                    ? 'border-espresso text-ink lg:bg-linen'
                    : 'border-transparent text-ink-secondary hover:text-ink lg:hover:bg-linen/60'
                )
              }
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}
