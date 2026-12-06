# Plan de travail — Staydine Web

Feuille de route technique et produit pour amener **Staydine Web** (`Vite 8 + React 19 + TypeScript`) de la version actuelle fonctionnelle jusqu'à la mise en production publique, en cohérence totale avec l'application mobile **Staydine** et le backend **GuestHub (Laravel 12 / Sanctum)**.

---

## 1. Socle déjà implémenté (Terminé)

- [x] **Design system éditorial unifié** : palette Deep Espresso (`#362B28`), Pure White (`#FFFFFF`), Warm Linen (`#F4F1EE`), Golden Star (`#F2B705`), typographie *Plus Jakarta Sans*, rayons resserrés (`6 / 8 / 12 / 16 px`), surfaces plates à filets `#ECE8E4`.
- [x] **Catalogue & recherche** : vue *Découvrir*, grilles *Hôtels* et *Restaurants*, recherche instantanée, tri (*Recommandés*, *Mieux notés*, *Prix croissant*), favoris persistés (`localStorage`).
- [x] **Réservations & pré-commande** :
  - Séjour hôtelier (choix chambre, dates, nuits, voyageurs, remise membre `-15 %`, mode de paiement).
  - Table restaurant (date, couverts, créneaux horaires, panier de pré-commande `+ / -`).
  - Dépôt d'avis clients en direct avec recalcul de la note moyenne.
- [x] **Pass QR & Espace Pro** : génération de QR code scannable (`qrcode`), téléchargement PNG (`staydine-<code>.png`), vérification et validation check-in (`POST /api/reservations/verify`).
- [x] **Sécurité & authentification** : client API `axios@^1.21.1` connecté à GuestHub, connexion/inscription Sanctum, Email OTP (6 chiffres), 2FA TOTP (QR code + activation/désactivation), gestion des erreurs `429` (rate-limiting).
- [x] **Qualité** : build TypeScript/Vite et ESLint à **0 erreur**.
- [x] Photos du catalogue servies par GuestHub : hôtels, chambres, restaurants et plats (`image`), image locale par défaut sinon.

---

## 1 bis. Phase 0 — Correctifs d'audit (3 décembre 2026, priorité absolue)

Constats détaillés (identifiants S* / C*) : `Staydine/Staydine/AUDIT_2026-12.md`. Architecture : `ARCHITECTURE.md`.

**Bloquants**
- [x] **C1** Connexion Google : Google One Tap + bouton officiel « Continuer avec Google » (Google Identity Services), jeton d'identité vérifié par GuestHub (`POST /api/auth/google/one-tap`), étape 2FA conservée. Bouton masqué si `VITE_GOOGLE_CLIENT_ID` est vide.
- [x] **C2** GuestHub accepte `FRONTEND_URL` (+ port de dev) comme retour de paiement. **À faire au déploiement :** `FRONTEND_URL=https://<site>` dans le `.env` de GuestHub, puis tester `?payment=return`.

**Sécurité**
- [x] **S3** `GET /me` au démarrage, intercepteur 401 → déconnexion (`setUnauthorizedHandler`), « Fermer toutes les sessions ».
- [x] **S4 / C17** Scanner Pro : n'affiche que la réponse de `/reservations/verify` (titulaire, unité, paiement, total) ; le contenu du QR et les réservations locales ne sont plus lus ; pré-commandes affichées au scan (**C3**).
- [x] **S5** Réservation / paiement refusés par l'API sans email vérifié ; lien « Vérifier mon email » vers `/compte/securite`.
- [x] **S11** `vite.config.ts` : build de production en échec si `VITE_API_URL` n'est pas en `https://`.
- [ ] **S18** ~~`sandbox` sur l'iframe de visite virtuelle~~ fait ; reste CSP + HSTS chez l'hébergeur.

**Conformité**
- [ ] **C5** Supprimer la réservation de démonstration `INITIAL_RESERVATIONS` (état initial `[]`).
- [ ] **C6** N'afficher que les données serveur pour les établissements GuestHub (plus de fusion avec `data/catalog.ts`, note `0` ≠ note fictive) ; consommer `image` et `opening`.
- [x] **C3** Pré-commande envoyée avec `booking_code` ; erreur affichée sans annuler la table ; total et lignes de la pré-commande relus depuis `table-reservations`.
- [x] **C4** Table choisie par le serveur (`restaurant_id`, table préférée en option) ; `pickTable` local supprimé, la table réellement attribuée est affichée.
- [x] Recherche de restaurants par date, heure et couverts (page d'accueil ou barre « Table libre » de la liste) : les restaurants complets ou fermés à cette heure sont masqués (affichables, grisés) ; la fiche s'ouvre sur les mêmes critères et grise les horaires complets.
- [x] Après la réservation : demandes spéciales (et heure d'arrivée pour un séjour) envoyées à la réservation et affichées côté pro ; politique d'annulation affichée sur la fiche et réglable dans les formulaires pro chambres / tables ; bouton « Modifier » dans Mes réservations (dates, heure, couverts, demandes, historique) ; page `/gerer-ma-reservation` (référence + code PIN, annulation sans compte, lien dans le pied de page) ; montant remboursé et politique dans la confirmation d'annulation.
- [x] **C7** `payment_method` envoyé à la réservation d'hôtel et relu depuis le serveur ; règle « Payer » commune avec le mobile (`canStartPayment` du contrat).
- [ ] **C14** Libellés de paiement identiques au mobile (`cancelled` ≠ « échoué »).
- [x] **C8** `role` typé (contrat partagé), espaces `/compte` et `/pro` gardés (`RequireRole` relit `GET /me`). *(Demandes partenaires côté API : à faire.)*
- [ ] **C12** Libellé neutre au lieu du premier établissement quand le lieu est introuvable.
- [ ] **C16** Mot de passe ≥ 8 caractères ; supprimer `AuthSecurityModal.tsx` (code mort).
- [ ] **C18** Afficher le total renvoyé par l'API (remise calculée côté serveur).
- [ ] **C19** Polling du paiement avec backoff.

**Architecture** : scinder les fichiers > 300 lignes (`AuthPage`, `App`, `AddEstablishmentPage`, `RestaurantDetailPage`, `BookingsViews`, `Layout`) vers `src/features/<x>/`.

**Espaces personnels & UI/UX** (cf. `Staydine/Staydine/ESPACES_PERSONNELS.md` et `UI_UX_PLAN.md`)
- [x] Socle : `src/app/guards.tsx` (`RequireAuth`, `RequireRole` relisant `GET /me`), `SpaceLayout` + sélecteur d'espace, `src/config/spaces.ts`, `src/api/spaces.ts`, `/compte/*` (aperçu, réservations, profil + suppression du compte, sécurité), `/pro/*` (établissements, check-in), session revalidée au démarrage.
- [ ] Chargement à la demande par espace (`React.lazy`) et table des routes dans `src/app/routes.tsx`.
- [ ] Composants transverses : `Skeleton`, `EmptyState`, `ErrorState`, `StatusBadge` (vocabulaire commun), `Stepper`, `Toast`, `Drawer`, `KpiTile`, `DataTable`.
- [ ] Espace Client `/compte/*` : aperçu, profil, réservations (+ pass `/compte/reservations/:code`), paiements, favoris, avis, sécurité, notifications, devenir partenaire.
- [ ] Espace Pro `/pro/*` : tableau de bord, réservations reçues, check-in, établissements (infos, chambres, tables, menu, horaires), encaissements, avis.
- [ ] Espace Admin `/admin/*` : partenaires, utilisateurs, établissements, avis, paiements.
- [ ] Redirections `/reservations` → `/compte/reservations`, ancien `/pro` → `/pro/check-in` ; onglet « Pro » retiré de la navigation publique.

---

## 2. Phase 1 — Routage, URLs partageables & SEO (Priorité haute)

Objectif : permettre le partage direct d'une fiche hôtel/restaurant et améliorer le référencement naturel.

- [x] `react-router-dom` installé, routes `/`, `/hotels`, `/hotels/:id`, `/hotels/:id/chambres`, `/restaurants`, `/restaurants/:id`, `/reservations`, `/pro`.
- [ ] Route `/compte` — Profil, sécurité Email OTP & 2FA TOTP.
- [ ] URLs à slug (`/hotels/:slug`) une fois le slug exposé par l'API.
- [ ] Ajouter les balises OpenGraph (`og:title`, `og:image`, `og:description`) et `sitemap.xml` / `robots.txt`.
- [ ] Gérer proprement les états de chargement (skeletons discrets en Warm Linen) et les pages `404`.

---

## 3. Phase 2 — Carte interactive & filtres avancés

Objectif : retrouver l'expérience de découverte géographique du mobile sur grand écran.

- [ ] Intégrer une carte interactive légère (**Leaflet** / `react-leaflet` ou **Mapbox GL**) affichant les hôtels et restaurants de Dakar, Almadies, Ngor, Plateau et Saly.
- [ ] Mettre en place une vue **Split-Screen** desktop (liste à gauche, carte sticky à droite) avec marqueurs de prix (`#362B28`) synchronisés au survol.
- [ ] Enrichir les filtres : ville/quartier, fourchette de prix (FCFA), équipements (piscine, vue mer, Wi-Fi, spa), type de cuisine, disponibilité par date.

---

## 4. Phase 3 — Paiements réels & persistance complète backend

Objectif : supprimer les données locales de démo et finaliser le tunnel transactionnel.

- [ ] **Synchronisation complète avec GuestHub** :
  - Charger l'historique des réservations authentifiées (`GET /api/hotel-reservations`, `GET /api/table-reservations`).
  - Persister les avis clients et les favoris côté serveur (avec synchronisation automatique entre mobile et web).
  - Annulation réelle côté API avec gestion de la politique d'annulation.
- [ ] **Passerelles de paiement Sénégal / International** :
  - Intégrer **Wave** et **Orange Money** (via PayDunya, PayTech ou API marchande dédiée) + **Carte bancaire** (Stripe / CinetPay).
  - Gérer les webhooks serveur GuestHub pour confirmer le paiement avant émission du Pass QR définitif.
- [ ] **Emails & notifications transactionnelles** : confirmation de réservation avec Pass QR en pièce jointe PDF/PNG et rappel J-1.

---

## 5. Phase 4 — Espace Pro complet (Hôteliers & Restaurateurs)

Objectif : transformer l'onglet *Espace Pro* en véritable outil de réception.

- [ ] **Scanner QR via webcam / caméra navigateur** (`html5-qrcode` ou `BarcodeDetector` API) en complément de la saisie manuelle.
- [ ] **Tableau de bord des arrivées du jour** : liste filtrable des check-ins attendus, validés et annulés.
- [ ] **Gestion des disponibilités** : ouverture/fermeture de chambres, gestion des créneaux horaires de table et mise à jour de la carte menu.
- [ ] Contrôle d'accès par rôle (`role: host | admin`) vérifié côté Laravel GuestHub.

---

## 6. Phase 5 — Sécurité web, tests & performance

Objectif : garantir la robustesse en production.

- [ ] **Sécurité front** :
  - Passer l'authentification web en **cookies `HttpOnly` + `SameSite=Lax` (Sanctum SPA CSRF)** au lieu de `localStorage` pour supprimer tout risque d'exfiltration de token par XSS.
  - Configurer une **Content-Security-Policy (CSP)** stricte, `X-Frame-Options: DENY` et `Strict-Transport-Security` au niveau du serveur web / CDN.
  - Vérifier CORS côté GuestHub (`config/cors.php`) pour n'autoriser que le domaine officiel de production.
- [ ] **Tests automatisés** :
  - Tests unitaires/composants (**Vitest** + Testing Library) sur le calcul des tarifs (`-15 %`), le panier pré-commande et les formulaires auth/2FA.
  - Tests E2E (**Playwright**) sur les parcours critiques : connexion + 2FA, réservation hôtel + Pass QR, réservation table + pré-commande, check-in Pro.
- [ ] **Performance** : conversion des visuels en **WebP/AVIF**, lazy-loading des images et code-splitting par route (`React.lazy`).

---

## 7. Phase 6 — Déploiement & exploitation

- [x] Dépôt Git dédié pour `staydine_web`.
- [ ] Pipeline CI (lint + `tsc -b` + tests + build).
- [ ] Déployer le front statique sur **Vercel**, **Cloudflare Pages** ou **Nginx** avec HTTPS forcé et variable d'environnement `VITE_API_URL=https://api.staydine.sn/api`.
- [ ] Brancher le monitoring d'erreurs (**Sentry**) et un suivi d'analytics respectueux de la vie privée (**Plausible** ou **Umami**).

---

## Récapitulatif de priorisation

| Phase | Livrable clé | Impact |
| :--- | :--- | :--- |
| **Phase 1** | Routage multi-pages, URLs partageables & SEO | Indispensable avant ouverture publique |
| **Phase 2** | Carte interactive split-screen & filtres avancés | Différenciation UX & parité mobile |
| **Phase 3** | Paiements Wave / Orange Money / Carte & synchro API | Monétisation réelle |
| **Phase 4** | Espace Pro (scanner webcam + gestion arrivées) | Adoption hôteliers & restaurateurs |
| **Phase 5** | Sanctum cookies `HttpOnly`, CSP & tests E2E | Sécurité & fiabilité production |
| **Phase 6** | CI/CD, domaine HTTPS & monitoring | Mise en ligne & exploitation |

---

## Feuille de route produit (3 décembre 2026)

Détail, existant et répartition API / apps : `Staydine/Staydine/ESPACES_PERSONNELS.md` §8.

**Client**
- [x] Avis et notes après une réservation réellement effectuée (check-in fait)
- [x] Historique des recherches et favoris synchronisés
- [x] Notifications de confirmation, modification et annulation (email, push, in-app)
- [x] Contacter directement un établissement
- [x] Gestion des remboursements

**Hôtelier et restaurateur**
- [x] Tableau de bord : statistiques de réservation et chiffre d’affaires
- [x] Gestion des disponibilités des chambres en temps réel
- [x] Gestion des menus, prix et horaires
- [x] Gestion des réservations et annulations
- [x] Gestion des employés et des accès

**Administration Staydine**
- [x] Validation des établissements avant publication
- [x] Gestion des utilisateurs et professionnels
- [x] Gestion des commissions
- [x] Suivi des réservations et transactions
- [x] Gestion des litiges et réclamations
