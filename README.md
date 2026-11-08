# QG Annecy : mise en ligne

Site du week-end « Opération Reblochon » (11 au 14 décembre 2026), porté depuis le design
Claude Design `QG Annecy.dc.html` (source archivée dans le dossier parent).

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html` | Page, styles, **configuration** (clés Supabase, dates, thème) |
| `qg-app.js` | L'application (sections, tricount, carte, photos…) |
| `qg-store.js` | Stockage partagé : Supabase si configuré, sinon navigateur |
| `supabase-setup.sql` | Script à lancer une fois dans Supabase |
| `hero-lac.jpg` | Photo du hero |

## 1. Créer la base Supabase (10 minutes, gratuit)

1. Créer un compte sur supabase.com, puis **New project** (région : Europe, Paris ou Francfort).
2. **SQL Editor > New query**, coller tout `supabase-setup.sql`, cliquer **Run**.
3. **Project Settings > API** : copier la *Project URL* et la clé *anon public*.
4. Dans `index.html`, remplir `supabaseUrl` et `supabaseAnonKey` dans `window.QG_CONFIG`.

Sans ces deux valeurs, le site marche en **mode local** : chaque téléphone garde ses
propres données, rien n'est partagé. Le pied de page indique le mode actif.

## 2. Mettre en ligne

Le plus simple : app.netlify.com/drop, glisser le dossier `site/` entier. Netlify donne
une URL du type `https://nom-au-hasard.netlify.app`, à renommer puis envoyer à la bande.

## Ce qui est partagé, ce qui ne l'est pas

- **Partagé en direct** (Supabase, temps réel) : la bande et les fiches, les créneaux
  proposés, les idées et votes, les dépenses, les photos (bucket `qg-photos`), les
  punchlines, les adresses ajoutées sur la carte, le lien de playlist et les sons proposés.
- **Propre à chaque téléphone** : « Tu es qui ? », le mode clair/sombre.

## Sécurité, à savoir

Pas de comptes : la clé publique permet de lire et d'écrire. Quiconque a l'URL du site
peut donc tout modifier ou supprimer. Le site est exclu des moteurs de recherche
(`noindex`), mais ne diffuse le lien qu'à la bande. Après le week-end, on peut mettre le
projet Supabase en pause.

## Écarts avec le prompt initial

Le design livré par Claude Design couvre les sections 1 à 6 du prompt plus la playlist.
La logistique (adresse, code, wifi, covoiturage), la checklist et les défis ne sont pas
encore designés : à demander dans une prochaine itération.
