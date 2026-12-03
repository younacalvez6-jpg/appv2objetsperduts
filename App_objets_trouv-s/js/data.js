(function (global) {
  "use strict";

  var CATEGORIES = [
    {
      id: "cles",
      label: "Clés",
      svg: '<circle cx="7.5" cy="15.5" r="4.5"></circle><path d="m21 2-9.6 9.6"></path><path d="m15.5 7.5 3 3L22 7l-3-3"></path>'
    },
    {
      id: "carte",
      label: "Carte & Badges",
      svg: '<rect width="20" height="14" x="2" y="5" rx="2"></rect><line x1="2" x2="22" y1="10" y2="10"></line>'
    },
    {
      id: "electronique",
      label: "Électronique",
      svg: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"></path>'
    },
    {
      id: "vetement",
      label: "Vêtement",
      svg: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"></path>'
    },
    {
      id: "sac",
      label: "Sac & Trousse",
      svg: '<path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"></path><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path><path d="M8 14h8"></path>'
    },
    {
      id: "bouteille",
      label: "Gourde & Repas",
      svg: '<path d="M10 2h4"></path><path d="M12 2v3"></path><rect width="8" height="15" x="8" y="6" rx="2"></rect><path d="M8 12h8"></path>'
    },
    {
      id: "lunettes",
      label: "Lunettes",
      svg: '<circle cx="6" cy="14" r="4"></circle><circle cx="18" cy="14" r="4"></circle><path d="M10 14h4"></path><path d="M2 14V9a2 2 0 0 1 2-2"></path><path d="M22 14V9a2 2 0 0 0-2-2"></path>'
    },
    {
      id: "autre",
      label: "Autre",
      svg: '<path d="m7.5 4.27 9 5.15"></path><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path><path d="m3.3 7 8.7 5 8.7-5"></path><path d="M12 22V12"></path>'
    }
  ];

  var CITIES = ["Brest", "Quimper", "Morlaix"];

  var PLACES = {
    "bu-sciences-brest": {
      id: "bu-sciences-brest",
      name: "BU Sciences – Le Bouguen",
      city: "Brest",
      type: "Bibliothèque universitaire",
      address: "6 avenue Victor Le Gorgeu, 29200 Brest",
      hours: "Lun–Ven 8h00–20h00 · Sam 9h00–17h00",
      email: "bu-sciences@ubo-exemple.fr",
      phone: "02 98 01 60 11",
      how: "Présentez-vous à l’accueil de la bibliothèque avec votre carte étudiante ou une pièce d’identité.",
      verifiedPartner: true
    },
    "bu-segalen-brest": {
      id: "bu-segalen-brest",
      name: "BU Droit-Lettres – Victor Segalen",
      city: "Brest",
      type: "Bibliothèque universitaire",
      address: "20 rue Duquesne, 29200 Brest",
      hours: "Lun–Ven 8h00–20h00 · Sam 9h00–17h00",
      email: "bu-segalen@ubo-exemple.fr",
      phone: "02 98 01 60 12",
      how: "Rendez-vous à la banque de prêt au rez-de-chaussée muni de votre carte étudiante.",
      verifiedPartner: true
    },
    "ubo-sciences-a": {
      id: "ubo-sciences-a",
      name: "UBO – Faculté des Sciences (Bât. A)",
      city: "Brest",
      type: "Campus universitaire",
      address: "6 avenue Victor Le Gorgeu, 29200 Brest",
      hours: "Lun–Ven 7h45–19h00",
      email: "accueil-sciences@ubo-exemple.fr",
      phone: "02 98 01 61 00",
      how: "Secrétariat général du bâtiment A, bureau d’accueil au rez-de-chaussée.",
      verifiedPartner: true
    },
    "ubo-segalen": {
      id: "ubo-segalen",
      name: "UBO – Faculté des Lettres (Segalen)",
      city: "Brest",
      type: "Campus universitaire",
      address: "20 rue Duquesne, 29200 Brest",
      hours: "Lun–Ven 7h45–19h30",
      email: "accueil-segalen@ubo-exemple.fr",
      phone: "02 98 01 63 00",
      how: "Loge d’accueil principale, juste après le hall d’entrée.",
      verifiedPartner: true
    },
    "crous-kergoat": {
      id: "crous-kergoat",
      name: "CROUS – Résidence Kergoat",
      city: "Brest",
      type: "Résidence étudiante",
      address: "2 rue du Commandant Drogou, 29200 Brest",
      hours: "Lun–Ven 8h30–17h30 (veilleur en soirée)",
      email: "residence-kergoat@crous-exemple.fr",
      phone: "02 98 03 10 20",
      how: "Accueil administratif de la résidence Kergoat sur présentation de votre badge résident.",
      verifiedPartner: true
    },
    "crous-bouguen": {
      id: "crous-bouguen",
      name: "CROUS – Résidence & RU Le Bouguen",
      city: "Brest",
      type: "Résidence & Restauration",
      address: "10 avenue Victor Le Gorgeu, 29200 Brest",
      hours: "Lun–Ven 8h30–17h00",
      email: "bouguen@crous-exemple.fr",
      phone: "02 98 03 10 45",
      how: "Guichet d’accueil de la cité universitaire ou caisse centrale du RU.",
      verifiedPartner: true
    },
    "suaps-brest": {
      id: "suaps-brest",
      name: "SUAPS – Halle des sports UBO",
      city: "Brest",
      type: "Salle de sport",
      address: "4 avenue Victor Le Gorgeu, 29200 Brest",
      hours: "Lun–Ven 8h30–21h30 · Sam 9h00–13h00",
      email: "suaps@ubo-exemple.fr",
      phone: "02 98 01 65 40",
      how: "Bureau des surveillants sportifs à l’entrée des vestiaires.",
      verifiedPartner: true
    },
    "bibus-liberte": {
      id: "bibus-liberte",
      name: "Bibus – Agence Place de la Liberté",
      city: "Brest",
      type: "Transports en commun",
      address: "33 avenue Georges Clemenceau, 29200 Brest",
      hours: "Lun–Sam 9h00–18h30",
      email: "objets-trouves@bibus-exemple.fr",
      phone: "02 98 80 30 30",
      how: "Service Objets Trouvés de l’agence commerciale (pièce d’identité exigée).",
      verifiedPartner: true
    },
    "gare-brest": {
      id: "gare-brest",
      name: "Gare SNCF de Brest",
      city: "Brest",
      type: "Gare & Transports",
      address: "Place du 19e Régiment d’Infanterie, 29200 Brest",
      hours: "Tous les jours 6h00–22h00",
      email: "gare-brest@transports-exemple.fr",
      phone: "02 98 00 36 35",
      how: "Espace services / objets trouvés en gare, sur présentation d’une pièce d’identité.",
      verifiedPartner: true
    },
    "mairie-brest": {
      id: "mairie-brest",
      name: "Mairie de Brest – Objets trouvés",
      city: "Brest",
      type: "Collectivité",
      address: "2 rue Frézier, 29200 Brest",
      hours: "Lun–Ven 8h30–17h30",
      email: "objets-trouves@mairie-brest-exemple.fr",
      phone: "02 98 00 80 80",
      how: "Bureau municipal des objets trouvés, rez-de-chaussée de l’Hôtel de Ville.",
      verifiedPartner: true
    },
    "bu-quimper": {
      id: "bu-quimper",
      name: "BU Quimper – Campus Pierre Jakez Hélias",
      city: "Quimper",
      type: "Bibliothèque universitaire",
      address: "18 avenue de la Plage des Gueux, 29000 Quimper",
      hours: "Lun–Ven 8h30–19h00",
      email: "bu-quimper@ubo-exemple.fr",
      phone: "02 98 90 40 10",
      how: "Banque d’accueil de la BU, sur présentation de votre carte étudiante.",
      verifiedPartner: true
    },
    "gare-quimper": {
      id: "gare-quimper",
      name: "Gare SNCF de Quimper",
      city: "Quimper",
      type: "Gare & Transports",
      address: "Place Louis Armand, 29000 Quimper",
      hours: "Tous les jours 6h30–21h30",
      email: "gare-quimper@transports-exemple.fr",
      phone: "02 98 00 36 36",
      how: "Guichet accueil voyageurs de la gare.",
      verifiedPartner: true
    },
    "iut-morlaix": {
      id: "iut-morlaix",
      name: "IUT de Brest – Site de Morlaix",
      city: "Morlaix",
      type: "Campus universitaire",
      address: "Quartier de la Madeleine, 29600 Morlaix",
      hours: "Lun–Ven 8h00–18h00",
      email: "accueil-morlaix@ubo-exemple.fr",
      phone: "02 98 62 70 00",
      how: "Secrétariat de l’IUT au bâtiment principal.",
      verifiedPartner: true
    }
  };

  var INITIAL_ITEMS = [
    {
      id: "item-101",
      title: "Trousseau de clés avec porte-clés phoque",
      category: "cles",
      placeId: "bu-sciences-brest",
      description: "Trois clés argentées sur un anneau bleu avec un petit porte-clés en feutrine grise en forme de phoque. Trouvé sur une table de travail.",
      spot: "Salle de lecture, 1er étage côté fenêtre",
      by: "Léa",
      depositMode: "desk",
      status: "confirmed",
      storageNote: "Casier accueil #12",
      hoursAgo: 2,
      image: null
    },
    {
      id: "item-102",
      title: "Écouteurs sans fil boîtier blanc",
      category: "electronique",
      placeId: "ubo-sciences-a",
      description: "Boîtier de charge blanc légèrement rayé à l’arrière, voyant vert fonctionnel. Retrouvé sous un siège après le cours de 10h.",
      spot: "Amphi A",
      by: "Hugo",
      depositMode: "desk",
      status: "pending",
      storageNote: "",
      hoursAgo: 5,
      image: null
    },
    {
      id: "item-103",
      title: "Gourde isotherme noire mate",
      category: "bouteille",
      placeId: "suaps-brest",
      description: "Gourde en inox 750 ml noire mate avec un autocollant Finistère sur le côté.",
      spot: "Gradins terrain de badminton",
      by: "Anonyme",
      depositMode: "desk",
      status: "confirmed",
      storageNote: "Étagère vestiaire nord",
      hoursAgo: 18,
      image: null
    },
    {
      id: "item-104",
      title: "Écharpe en laine bleu marine",
      category: "vetement",
      placeId: "bibus-liberte",
      description: "Grande écharpe tricotée bleu marine oubliée sur un siège du tramway ligne A direction Porte de Plouzané.",
      spot: "Tramway ligne A, vers 18h15",
      by: "Inès",
      depositMode: "desk",
      status: "pending",
      storageNote: "",
      hoursAgo: 26,
      image: null
    },
    {
      id: "item-105",
      title: "Carte KorriGo & carte étudiante UBO",
      category: "carte",
      placeId: "bu-segalen-brest",
      description: "Porte-cartes transparent contenant une carte KorriGo et une carte étudiante UBO (photo masquée par sécurité).",
      spot: "Près des casiers du hall",
      by: "Malo",
      depositMode: "desk",
      status: "confirmed",
      storageNote: "Tiroir sécurisé accueil",
      hoursAgo: 31,
      image: null
    },
    {
      id: "item-106",
      title: "Lunettes de vue monture écaille",
      category: "lunettes",
      placeId: "crous-kergoat",
      description: "Paire de lunettes avec monture fine écaille claire dans un étui rigide vert sauge.",
      spot: "Laverie du bâtiment B",
      by: "Sacha",
      depositMode: "keeper",
      status: "pending",
      storageNote: "",
      hoursAgo: 44,
      image: null
    },
    {
      id: "item-107",
      title: "Trousse en toile beige avec calculatrice",
      category: "sac",
      placeId: "crous-bouguen",
      description: "Trousse zippée beige contenant des stylos, des surligneurs pastel et une calculatrice scientifique.",
      spot: "Salle de repas du RU",
      by: "Chloé",
      depositMode: "desk",
      status: "confirmed",
      storageNote: "Bureau caisse centrale",
      hoursAgo: 52,
      image: null
    },
    {
      id: "item-108",
      title: "Parapluie compact vert forêt",
      category: "autre",
      placeId: "bu-quimper",
      description: "Parapluie pliant vert forêt avec dragonne en bois clair, laissé dans le porte-parapluies.",
      spot: "Entrée principale",
      by: "Nolan",
      depositMode: "desk",
      status: "confirmed",
      storageNote: "Porte-parapluies accueil",
      hoursAgo: 70,
      image: null
    },
    {
      id: "item-109",
      title: "Chargeur USB-C 65W blanc",
      category: "electronique",
      placeId: "ubo-segalen",
      description: "Adaptateur secteur USB-C blanc avec câble tressé de 2 mètres. Déjà récupéré par son propriétaire.",
      spot: "Salle B204",
      by: "Élodie",
      depositMode: "desk",
      status: "recovered",
      storageNote: "Restitué le 28/11",
      hoursAgo: 96,
      image: null
    }
  ];

  global.RETROUVE_DATA = {
    CATEGORIES: CATEGORIES,
    CITIES: CITIES,
    PLACES: PLACES,
    INITIAL_ITEMS: INITIAL_ITEMS
  };
})(window);
