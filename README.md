# Le QG : l'appli du week-end

Appli de la bande pour l'« Opération Reblochon » (Annecy, 11 au 14 décembre 2026), installable
sur le téléphone. React 18 + htm sans construction, Supabase pour les données partagées,
Netlify pour l'hébergement et les notifications.

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html` | Page, styles, **configuration** (clés publiques Supabase, dates), version de l'appli |
| `qg-app.js` | L'application (écrans, feuilles, tutoriel, programme, comptes, carte, roue…) |
| `qg-logic.js` | Logique pure et testée : migration du programme, idées à voter, parts et remboursements, roue, spots |
| `qg-store.js` | Stockage partagé : Supabase si configuré, sinon navigateur (mode test) |
| `sw.js` | Service worker : appli hors ligne et mise à jour des téléphones |
| `netlify/functions/` | `notify` (notifications après une publication, annonces), `ouverture` (rappel le 11/12), `annonce-idees` (annonce planifiée) |
| `netlify/lib/push.mjs` | Envoi des notifications (5 par jour et par téléphone au plus) |
| `tests/` | `python tests/run.py` lance les tests dans Chrome sans fenêtre |
| `supabase-setup.sql`, `supabase-notifs.sql` | Scripts lancés une fois dans Supabase |

## Données (table `qg_items` : kind, id, data)

| kind | Contenu |
|---|---|
| `people` | La bande et les fiches (`tuto` : version du tutoriel déjà vue) |
| `events` | Le programme : `{ id, day, time, title, kind: plan / idea, by, going[], votes[], seen[], createdAt }` |
| `expenses` | Dépenses : `for` (personnes), `shares` facultatif `{ nom: montant }` si les parts sont ajustées |
| `payments` | Remboursements : `{ id, from, to, amount, method, createdAt }` |
| `info` | `qg` (adresse, wifi, lien WhatsApp), `migration-programme`, `annonce-idees` |
| `photos`, `quotes`, `spots`, `tracks`, `playlistUrl` | Le fil, la carte, la playlist |
| `proposals`, `ideas` | Programme de la v1, **en lecture seule** : converti une fois en `events` au chargement |

## Mettre en ligne une nouvelle version

1. `python tests/run.py` doit afficher « OK ».
2. Augmenter ensemble `VERSION` dans `sw.js`, `window.QG_VERSION` et les `?v=` des scripts dans
   `index.html` : c'est ce qui fait recharger les téléphones (au premier moment calme).
3. Un seul `git push` sur `main` : chaque déploiement Netlify coûte 15 crédits (300 par mois).

## Notifications

- Après une photo, une dinguerie ou une dépense (`notify`), rappel d'ouverture le 11/12 à 15 h.
- « Propose tes idées » : une seule fois, envoyée ou planifiée par l'orga depuis Moi
  (planification seulement pendant le week-end).

## Sécurité, à savoir

Pas de comptes : la clé publique permet de lire et d'écrire. Quiconque a l'URL de l'appli peut
donc tout modifier. Le site est exclu des moteurs de recherche (`noindex`), le dépôt git est
public : aucun secret ni lien privé (wifi, WhatsApp) dans le code, ils vivent dans la base.
Après le week-end, on peut mettre le projet Supabase en pause.
