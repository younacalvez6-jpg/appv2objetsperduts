# Retrouvé — Gestion des objets perdus et trouvés (Brest & campus)

Prototype fonctionnel d’application web pour retrouver et déclarer des objets perdus sur les campus de Brest (UBO, BU, résidences CROUS, SUAPS, Bibus, Gare, Mairie) et les villes voisines.

## Fonctionnalités

- **J’ai perdu un objet** :
  - Moteur de recherche guidé : sélection de la **ville** puis des **lieux disponibles** dans cette ville.
  - Filtres par **catégorie**, **statut de dépôt** et recherche par mot-clé en temps réel.
  - Fiche détaillée de l’objet avec informations du lieu (adresse, horaires, modalités de récupération, téléphone, e-mail).
  - Messagerie intégrée permettant de contacter soit le **lieu de dépôt**, soit la **personne ayant trouvé l’objet**.
- **J’ai trouvé un objet** :
  - Publication avec ajout/prise de photo (redimensionnement automatique côté navigateur) ou glisser-déposer.
  - Choix de la catégorie, description détaillée, sélection ville → lieu de dépôt avec aperçu des horaires.
  - Option : objet déjà déposé à l’accueil du lieu ou conservé temporairement par le trouveur.
- **Espace établissements** :
  - Interface dédiée aux gestionnaires de lieux (BU, secrétariats, résidences, accueil Bibus…).
  - Confirmation en un clic qu’un objet est bien disponible en attente de récupération, ajout d’une note de rangement interne (ex. « Casier #12 ») et passage au statut « Récupéré ».
- **Persistance locale** :
  - Les annonces ajoutées, les confirmations des établissements et les messages sont conservés dans le navigateur (`localStorage`), avec un bouton pour réinitialiser la démo à tout moment.

## Structure du projet

```text
App_objets_trouv-s/
├── index.html        # Structure principale de l'application
├── styles/
│   └── main.css      # Design system clair/sombre et responsive
├── js/
│   ├── data.js       # Villes, établissements de Brest/Quimper/Morlaix et données initiales
│   ├── store.js      # Sauvegarde locale (localStorage)
│   └── app.js        # Logique d'interface, recherche, formulaire et espace lieu
└── README.md
```

## Utilisation sans installation (aucun outil technique requis)

1. **En local** : ouvrez simplement le fichier `index.html` dans votre navigateur (Chrome, Edge, Firefox, Safari).
2. **En ligne avec GitHub Pages** :
   - Déposez ce projet sur votre dépôt GitHub (`https://github.com/younacalvez6-jpg/App_objets_trouv-s.git`).
   - Dans GitHub : **Settings → Pages → Source : Deploy from a branch → Branch : `main` / `/ (root)`**.
   - Votre application sera accessible en ligne en quelques secondes.

## Évolutions possibles vers une version commerciale

- Base de données temps réel (Supabase / Firebase) et authentification sécurisée pour les établissements partenaires.
- Notifications automatiques par e-mail ou SMS lorsqu’un objet correspondant est déposé.
- Génération de QR codes à afficher à l’accueil des BU, résidences et transports.
- Tableau de bord statistiques (taux de restitution, délais moyens) pour les universités et collectivités.
