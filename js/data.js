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

  var QUICK_COLORS = [
    "Noir",
    "Blanc",
    "Gris / Argenté",
    "Bleu",
    "Vert",
    "Rouge",
    "Beige / Marron",
    "Jaune / Doré"
  ];

  var QUICK_TRAITS = [
    "Bon état",
    "Avec étui / housse",
    "Rayé / usé",
    "Avec porte-clés",
    "Autocollant / motif"
  ];

  var CITIES = ["Brest", "Quimper", "Morlaix"];

  var PLACES = {
    "bu-sciences-brest": {
      id: "bu-sciences-brest",
      name: "Campus Le Bouguen — Secteur BU Sciences",
      city: "Brest",
      type: "Zone campus UBO",
      address: "6 avenue Victor Le Gorgeu, 29200 Brest",
      how: "Point de dépôt indiqué par la personne ayant trouvé l’objet sur ce secteur du campus."
    },
    "ubo-sciences-a": {
      id: "ubo-sciences-a",
      name: "Campus Le Bouguen — UFR Sciences (Bât. A–G)",
      city: "Brest",
      type: "Zone campus UBO",
      address: "6 avenue Victor Le Gorgeu, 29200 Brest",
      how: "Secteur des amphithéâtres et salles de cours du Bouguen."
    },
    "plouzane-technopole": {
      id: "plouzane-technopole",
      name: "Plouzané — Technopôle Brest-Iroise (ESIAB / IUEM)",
      city: "Brest",
      type: "Zone campus Plouzané",
      address: "Technopôle Brest-Iroise, 29280 Plouzané",
      how: "Secteur des bâtiments universitaires et écoles de Plouzané."
    },
    "bu-segalen-brest": {
      id: "bu-segalen-brest",
      name: "Campus Segalen — Secteur BU Lettres & SHS",
      city: "Brest",
      type: "Zone campus UBO",
      address: "20 rue Duquesne, 29200 Brest",
      how: "Secteur de la bibliothèque du campus centre-ville."
    },
    "ubo-segalen": {
      id: "ubo-segalen",
      name: "Campus Segalen — UFR Lettres & Droit",
      city: "Brest",
      type: "Zone campus UBO",
      address: "20 rue Duquesne, 29200 Brest",
      how: "Hall principal et bâtiments d’enseignement du site Segalen."
    },
    "suaps-brest": {
      id: "suaps-brest",
      name: "Campus Le Bouguen — Secteur Sport / Halle",
      city: "Brest",
      type: "Zone campus UBO",
      address: "4 avenue Victor Le Gorgeu, 29200 Brest",
      how: "Abords et entrée des installations sportives universitaires."
    },
    "crous-bouguen": {
      id: "crous-bouguen",
      name: "Campus Le Bouguen — Secteur RU & Résidence",
      city: "Brest",
      type: "Zone campus Brest",
      address: "10 avenue Victor Le Gorgeu, 29200 Brest",
      how: "Secteur restauration universitaire et résidences du Bouguen."
    },
    "crous-kergoat": {
      id: "crous-kergoat",
      name: "Secteur Kergoat — Résidence universitaire",
      city: "Brest",
      type: "Zone campus Brest",
      address: "2 rue du Commandant Drogou, 29200 Brest",
      how: "Secteur des résidences étudiantes de Kergoat."
    },
    "bu-quimper": {
      id: "bu-quimper",
      name: "Campus de Quimper — Pôle Pierre Jakez Hélias",
      city: "Quimper",
      type: "Zone campus UBO",
      address: "18 avenue de la Plage des Gueux, 29000 Quimper",
      how: "Campus universitaire de Quimper."
    },
    "iut-morlaix": {
      id: "iut-morlaix",
      name: "Site de Morlaix — Campus IUT",
      city: "Morlaix",
      type: "Zone campus UBO",
      address: "Quartier de la Madeleine, 29600 Morlaix",
      how: "Site universitaire de Morlaix."
    }
  };

  var INITIAL_ITEMS = [
    {
      id: "item-101",
      title: "Trousseau de clés",
      category: "cles",
      placeId: "bu-sciences-brest",
      description: "Clés · Gris / Argenté · Avec porte-clés. Trouvé sur une table de travail.",
      spot: "1er étage côté fenêtre",
      by: "Léa",
      depositMode: "desk",
      status: "available",
      claimedBy: "",
      hoursAgo: 2,
      image: null
    },
    {
      id: "item-102",
      title: "Écouteurs sans fil",
      category: "electronique",
      placeId: "ubo-sciences-a",
      description: "Électronique · Blanc · Rayé / usé. Retrouvé sous un siège après le cours de 10h.",
      spot: "Amphi A",
      by: "Hugo",
      depositMode: "desk",
      status: "available",
      claimedBy: "",
      hoursAgo: 5,
      image: null
    },
    {
      id: "item-103",
      title: "Gourde isotherme",
      category: "bouteille",
      placeId: "plouzane-technopole",
      description: "Gourde & Repas · Bleu · Autocollant / motif. Oubliée près des tables du hall.",
      spot: "Hall principal ESIAB",
      by: "Maël",
      depositMode: "desk",
      status: "available",
      claimedBy: "",
      hoursAgo: 11,
      image: null
    },
    {
      id: "item-104",
      title: "Carte étudiante / transport",
      category: "carte",
      placeId: "bu-segalen-brest",
      description: "Carte & Badges · Bon état. Retrouvée près des casiers du hall.",
      spot: "Hall d’entrée",
      by: "Malo",
      depositMode: "desk",
      status: "recovery_pending",
      claimedBy: "camille.m@etudiant.univ-brest.fr",
      hoursAgo: 20,
      image: null
    },
    {
      id: "item-105",
      title: "Lunettes de vue avec étui",
      category: "lunettes",
      placeId: "crous-kergoat",
      description: "Lunettes · Vert · Avec étui / housse.",
      spot: "Bâtiment B",
      by: "Sacha",
      depositMode: "keeper",
      status: "available",
      claimedBy: "",
      hoursAgo: 32,
      image: null
    },
    {
      id: "item-106",
      title: "Trousse en toile avec calculatrice",
      category: "sac",
      placeId: "crous-bouguen",
      description: "Sac & Trousse · Beige / Marron · Bon état.",
      spot: "Salle de repas",
      by: "Chloé",
      depositMode: "desk",
      status: "available",
      claimedBy: "",
      hoursAgo: 48,
      image: null
    },
    {
      id: "item-107",
      title: "Parapluie compact",
      category: "autre",
      placeId: "bu-quimper",
      description: "Autre · Vert · Bon état. Laissé près de l’entrée.",
      spot: "Entrée principale",
      by: "Nolan",
      depositMode: "desk",
      status: "available",
      claimedBy: "",
      hoursAgo: 64,
      image: null
    }
  ];

  global.KAVET_DATA = {
    CATEGORIES: CATEGORIES,
    QUICK_COLORS: QUICK_COLORS,
    QUICK_TRAITS: QUICK_TRAITS,
    CITIES: CITIES,
    PLACES: PLACES,
    INITIAL_ITEMS: INITIAL_ITEMS
  };
})(window);
