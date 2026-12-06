import { lazy, Suspense, type ReactNode } from 'react';

/*
 * Optional spaces, downloaded on demand: the Pro space only by professionals, the account space
 * only by signed-in guests. Each `import()` becomes its own chunk in the public build.
 */
export const ProSpace = lazy(() => import('../features/pro/ProSpace').then((m) => ({ default: m.ProSpace })));
export const ProScannerView = lazy(() => import('../features/pro/ProScanner').then((m) => ({ default: m.ProScannerView })));
export const AccountSpace = lazy(() => import('../features/account/AccountSpace').then((m) => ({ default: m.AccountSpace })));
export const FavoritesPage = lazy(() => import('../features/account/FavoritesPage').then((m) => ({ default: m.FavoritesPage })));

/** Small loader shown while a space's chunk downloads. */
export function SpaceSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div role="status" className="flex min-h-[40vh] items-center justify-center gap-3 text-sm text-ink-secondary">
          <span className="size-4 animate-spin rounded-full border-2 border-line border-t-espresso" aria-hidden="true" />
          Chargement…
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
