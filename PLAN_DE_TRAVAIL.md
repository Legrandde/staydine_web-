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

---

## 2. Phase 1 — Routage, URLs partageables & SEO (Priorité haute)

Objectif : permettre le partage direct d'une fiche hôtel/restaurant et améliorer le référencement naturel.

- [ ] Installer `react-router-dom` et découper l'application en routes dédiées :
  - `/` — Découvrir
  - `/hotels` et `/hotels/:slug` — Liste et fiche détaillée d'un hôtel
  - `/restaurants` et `/restaurants/:slug` — Liste et fiche détaillée d'un restaurant
  - `/reservations` — Mes réservations et Pass QR
  - `/pro` — Espace hôtelier / restaurateur
  - `/compte` — Profil, sécurité Email OTP & 2FA TOTP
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

- [ ] Initialiser un dépôt Git dédié pour `staydine_web` (séparé de tout autre projet parent) avec pipeline CI (lint + `tsc -b` + tests + build).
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
