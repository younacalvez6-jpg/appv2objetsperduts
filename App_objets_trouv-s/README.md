# Retrouvé — Gestion des objets perdus et trouvés (Brest & campus)

Application web moderne et responsive pour retrouver et déclarer des objets perdus sur les campus de Brest (UBO, BU, résidences CROUS, SUAPS, Bibus, Gare, Mairie) et les villes voisines.

## Fonctionnalités

- **J’ai perdu un objet** :
  - Recherche guidée : **Ville → Lieu précis**, filtres par catégorie, statut de dépôt et mot-clé en temps réel.
  - Fiche détaillée avec adresse, horaires, modalités de récupération, téléphone, e-mail et messagerie intégrée (vers le lieu de dépôt ou la personne ayant trouvé l’objet).
- **J’ai trouvé un objet** :
  - Formulaire avec ajout/prise de photo (redimensionnement automatique) ou glisser-déposer.
  - Sélection ville → lieu de dépôt avec aperçu des horaires, ou option « je garde l’objet temporairement ».
- **Espace établissements** :
  - Interface dédiée aux gestionnaires de lieux pour confirmer qu’un objet est disponible à l’accueil, noter son emplacement interne (ex. « Casier #12 ») et le marquer comme restitué.
- **Liens de démo à partager** :
  - Bouton **Partager** dans l’en-tête pour copier des liens directs vers la vue étudiant (`?view=lost`), le dépôt rapide (`?view=found`), la démo partenaire (`?view=manager&place=bu-sciences-brest`) ou une fiche objet (`?item=item-101`).

## Mettre l’application en ligne (pour la faire tester sans installation)

### Option A — Netlify Drop (la plus rapide, 10 secondes)
1. Rendez-vous sur `https://app.netlify.com/drop`.
2. Glissez-déposez le dossier `App_objets_trouv-s` dans la page.
3. Netlify vous donne immédiatement un lien public (`https://....netlify.app`) à envoyer à vos testeurs.

### Option B — GitHub Pages (gratuit et permanent)
1. Placez les fichiers (`index.html`, `README.md`, `styles/`, `js/`, `supabase/`) à la racine de votre dépôt GitHub.
2. Dans votre dépôt GitHub : **Settings → Pages → Branch : `main` / `/ (root)` → Save**.
3. Votre lien public sera disponible à l’adresse `https://votre-nom.github.io/nom-du-depot/`.

## Base de données partagée en ligne (Supabase — facultatif, sans serveur)

Par défaut, l’application fonctionne en **mode démo locale** (`localStorage` du navigateur) : idéale pour une démonstration rapide, mais chaque utilisateur voit uniquement ses propres ajouts.

Pour que **tous les testeurs en ligne voient les mêmes objets, confirmations et messages en temps réel** :
1. Créez un compte gratuit sur `https://supabase.com` et cliquez sur **New Project**.
2. Dans le menu de gauche, ouvrez **SQL Editor → New Query**, collez tout le contenu du fichier `supabase/schema.sql`, puis cliquez sur **Run**.
3. Allez dans **Project Settings → API** et copiez :
   - **Project URL**
   - **anon public key**
4. Ouvrez le fichier `js/config.js` et collez ces deux valeurs dans `supabaseUrl` et `supabaseAnonKey`.
5. Mettez à jour vos fichiers en ligne : la mention **« Base de données en ligne partagée (Supabase) »** apparaîtra automatiquement en bas de page.

## Structure du projet

```text
App_objets_trouv-s/
├── index.html          # Interface principale + modales détail et liens de démo
├── styles/
│   └── main.css        # Design system clair/sombre et responsive
├── js/
│   ├── data.js         # Villes, établissements et données de démonstration
│   ├── config.js       # Clés Supabase (vides = mode démo locale)
│   ├── store.js        # Couche de persistance (localStorage ou Supabase REST API)
│   └── app.js          # Logique d'interface, routage par URL et liens de démo
├── supabase/
│   └── schema.sql      # Script SQL prêt à l'emploi pour créer la base partagée
└── README.md
```
