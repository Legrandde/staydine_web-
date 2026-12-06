# Architecture Staydine Web (Vite + React 19 + TypeScript)

Site web de Staydine (clients et espace Pro). Il consomme la même API que l'app mobile :

| Dépôt | Rôle |
|---|---|
| `GuestHub` | API Laravel 12 + Sanctum, source de vérité (prix, codes, disponibilités, paiements) |
| `Staydine/Staydine` | App mobile Expo, référence fonctionnelle et visuelle |
| `staydine_web` (ce dépôt) | Site web, parité fonctionnelle avec le mobile |

## Règles (alignées sur le mobile)
1. **Le serveur décide** : le web n'invente ni prix, ni `booking_code`, ni statut de paiement. Il affiche la
   réponse de GuestHub et affiche les erreurs serveur au lieu de les masquer par une fausse confirmation.
2. **Jamais d'appel HTTP dans un composant** : passer par `src/api/*` via un hook (`src/hooks/*`).
3. **Fichiers ≤ 300 lignes**, regroupés par cohésion. Au-delà, scinder par sous-famille.
4. **Pages = composition** de composants. L'état et les appels vivent dans un hook `useXxx`.
5. **Styles via les tokens** Tailwind (`src/index.css`) et les primitives de `components/ui.tsx`. Pas de couleur en dur.
   Règle 60-30-10 identique au mobile (ivoire/lin 60 %, espresso `#362B28` 30 %, or `#F2B705` 10 %).
6. Textes UI en français, code et noms en anglais. Mêmes noms de champs que l'API (snake_case dans les DTO,
   mappés en camelCase dans `types.ts`).

## Arborescence actuelle
```
src/main.tsx               BrowserRouter + App
src/App.tsx                Table des routes et câblage des pages (à alléger)
src/api/client.ts          Client axios, URL de base (VITE_API_URL), token, erreurs (422/401/403/429)
src/api/bookings.ts        Réservations hôtel/table, commandes, vérification du pass
src/api/payments.ts        Création du paiement, relecture du statut, moyens en ligne
src/hooks/useAppData.ts    Session, catalogue, favoris, réservations (useAppData, useSession)
src/hooks/usePayment.ts    Tunnel de paiement (checkout → retour → statut serveur)
src/components/            Pages et composants (Layout, Landing, Listing, fiches, Auth, Bookings, QR, Pro…)
src/components/ui.tsx      Primitives (Button, Alert, Container…)
src/data/catalog.ts        Catalogue de démonstration (à remplacer par l'API, cf. plan)
src/lib/utils.ts           Helpers purs (format, scroll…)
src/types.ts               Types du domaine
```

## Routes
| Chemin | Page |
|---|---|
| `/` | Découvrir (landing) |
| `/hotels`, `/hotels/:id`, `/hotels/:id/chambres` | Liste, fiche, choix de chambre et réservation |
| `/restaurants`, `/restaurants/:id` | Liste, fiche, réservation de table et pré-commande |
| `/reservations` | Mes réservations et pass QR |
| `/pro` | Espace Pro : vérification du pass (`POST /reservations/verify`, rôles host/admin) |
| `*` | Redirection vers `/` |

## Espaces
| Espace | Application | Chargement | Session |
|---|---|---|---|
| Client (`/`, `/compte`) | Site public (`index.html` → `src/main.tsx`, `npm run build` → `dist/`) | Catalogue dans le bundle principal ; `/compte` chargé à la demande (`React.lazy`) | Token public (localStorage) |
| Pro (`/pro`) | Site public | **Lazy** (`src/app/lazySpaces.tsx`) : le code n'est téléchargé que par les pros | Même session que le client, rôle relu par `GET /me` |
| Admin | **Application séparée** (`admin/index.html` → `src/admin/main.tsx`, `vite.admin.config.ts`, `npm run dev:admin` port 5174, `npm run build:admin` → `dist-admin/`) | Bundle à part, jamais inclus dans le site public | Session admin dédiée |

- **Admin = déploiement séparé** sur son sous-domaine (ex. `admin.staydine.sn`, `VITE_ADMIN_URL`). Sur le site public,
  `/admin*` redirige vers `VITE_ADMIN_URL` (sinon « Page introuvable ») ; aucun module admin n'y est importé.
- **Connexion admin** : `POST /api/admin/auth/login { email, password, totp_code }` → `{ token, user, expires_at }`.
  La **2FA est obligatoire** (403 `admin_totp_required` : l'activer depuis Mon espace › Sécurité du site public),
  403 `admin_ip_denied` si l'IP n'est pas autorisée. Déconnexion : `POST /api/admin/auth/logout`.
- **Token admin** en `sessionStorage` (`staydine_admin_session`, fermé avec l'onglet), déconnexion automatique à
  `expires_at` et sur 401 `admin_session_required`. Client axios propre (`src/admin/adminApi.ts`) : les pages
  `src/features/admin/*` passent par `src/api/http.ts`, que l'application admin branche sur ce client au démarrage.
  Le token du site public n'est jamais partagé.
- Journal d'audit : `/admin/journal` (`GET /api/admin/audit-logs`, paginé).

## Espaces personnels & UI/UX
Les espaces `/compte` (client), `/pro` (host) et `/admin` (admin, application séparée ci-dessus), leurs gardes (`RequireAuth`, `RequireRole`) et
`SpaceLayout` sont décrits dans `Staydine/Staydine/ESPACES_PERSONNELS.md`. Écrans, états et vocabulaire des statuts :
`Staydine/Staydine/UI_UX_PLAN.md`.

## Arborescence cible (refactor progressif)
```
src/app/            routes.tsx (table des routes), App.tsx (layout + providers)
src/features/<x>/   Page(s) + components.tsx + hooks.ts par parcours : discover, hotels, restaurants,
                    booking, reservations, pro, auth, security
src/components/ui/  Primitives par famille (Buttons, Inputs, Feedback, Layout…)
src/api/            Un fichier par domaine : client, auth, catalog, bookings, payments
src/hooks/          Hooks transverses (session, paiement)
```
Fichiers à scinder en priorité (> 300 lignes) : `AuthPage.tsx` (752), `App.tsx` (422),
`AddEstablishmentPage.tsx` (411), `RestaurantDetailPage.tsx` (408), `BookingsViews.tsx` (396), `Layout.tsx` (381).

## Paiement en ligne
`usePayment` appelle `POST /payments { booking_code, payment_method, return_url }`, redirige vers `checkout_url`,
puis, au retour, relit `GET /payments/{id}`. Seul ce statut serveur fait foi. Le `return_url` du web doit figurer dans
`PAYMENT_ALLOWED_RETURN_PREFIXES` côté GuestHub (ex. `https://staydine.sn/`).

## Vérifications
`npm run lint` · `npm run build` (`tsc -b` + Vite, site public) · `npm run build:admin` (application admin)
