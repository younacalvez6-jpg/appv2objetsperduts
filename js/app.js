(function (global) {
  "use strict";

  var DATA = global.KAVET_DATA;
  var STORE = global.KavetStore;

  var state = {
    view: "lost", // "lost" | "found" | "manager"
    activeItemId: null,
    messageTarget: "place", // "place" | "finder"
    photoData: null,
    selectedColor: "",
    selectedTraits: [],
    descriptionEditedManually: false
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    var div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  }

  function getCategory(catId) {
    for (var i = 0; i < DATA.CATEGORIES.length; i++) {
      if (DATA.CATEGORIES[i].id === catId) return DATA.CATEGORIES[i];
    }
    return DATA.CATEGORIES[DATA.CATEGORIES.length - 1];
  }

  function getPlace(placeId) {
    return DATA.PLACES[placeId] || null;
  }

  function getPlacesByCity(city) {
    return Object.keys(DATA.PLACES)
      .map(function (id) { return DATA.PLACES[id]; })
      .filter(function (place) { return place.city === city; });
  }

  function formatRelativeTime(timestamp) {
    var diffMinutes = Math.max(0, Math.round((Date.now() - timestamp) / 60000));
    if (diffMinutes < 2) return "À l’instant";
    if (diffMinutes < 60) return "Il y a " + diffMinutes + " min";
    var diffHours = Math.round(diffMinutes / 60);
    if (diffHours < 24) return "Il y a " + diffHours + " h";
    var diffDays = Math.round(diffHours / 24);
    if (diffDays === 1) return "Hier";
    return "Il y a " + diffDays + " jours";
  }

  function formatClock(timestamp) {
    var d = new Date(timestamp);
    return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  }

  function getStatusMeta(item) {
    if (item.status === "recovery_pending") {
      return {
        cls: "pending",
        label: "Récupération en attente de validation"
      };
    }
    if (item.depositMode === "keeper") {
      return {
        cls: "confirmed",
        label: "Disponible · Chez le trouveur"
      };
    }
    return {
      cls: "confirmed",
      label: "Disponible"
    };
  }

  function renderCategorySvg(category, size) {
    var px = size || 34;
    return (
      '<svg viewBox="0 0 24 24" width="' + px + '" height="' + px + '" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      category.svg +
      "</svg>"
    );
  }

  /* Les photos ne sont jamais affichées publiquement ; on affiche uniquement l'icône de catégorie. */
  function renderPublicThumbHtml(item, size, showPrivacyNote) {
    var cat = getCategory(item.category);
    var privacyHtml = "";
    if (showPrivacyNote && item.image) {
      privacyHtml = '<span class="privacy-photo-note">Photo privée enregistrée (vérifiée uniquement lors de la validation du retrait).</span>';
    } else if (!showPrivacyNote && item.image) {
      privacyHtml = '<span class="privacy-photo-note">Photo privée protégée</span>';
    }
    return (
      '<div class="thumb-placeholder">' +
      renderCategorySvg(cat, size || 36) +
      "<span>" + escapeHtml(cat.label) + "</span>" +
      privacyHtml +
      "</div>"
    );
  }

  /* Dans l'espace de validation des retraits, le point de dépôt peut vérifier la photo privée. */
  function renderVerificationThumbHtml(item, size) {
    if (item.image) {
      return '<img src="' + item.image + '" alt="Photo privée pour vérification de ' + escapeHtml(item.title) + '">';
    }
    var cat = getCategory(item.category);
    return (
      '<div class="thumb-placeholder">' +
      renderCategorySvg(cat, size || 30) +
      "<span>" + escapeHtml(cat.label) + "</span>" +
      "</div>"
    );
  }

  function renderSelectOptions(items, firstOption) {
    var html = firstOption
      ? '<option value="' + escapeHtml(firstOption.value) + '">' + escapeHtml(firstOption.label) + "</option>"
      : "";
    for (var i = 0; i < items.length; i++) {
      html += '<option value="' + escapeHtml(items[i].value) + '">' + escapeHtml(items[i].label) + "</option>";
    }
    return html;
  }

  function populatePlaceSelect(selectEl, city, allLabel) {
    var places = getPlacesByCity(city).map(function (p) {
      return { value: p.id, label: p.name };
    });
    var first = allLabel ? { value: "", label: allLabel } : null;
    selectEl.innerHTML = renderSelectOptions(places, first);
  }

  function showToast(message) {
    var el = $("toast");
    el.textContent = message;
    el.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () {
      el.hidden = true;
    }, 2600);
  }

  /* Theme */
  function applyTheme(theme) {
    if (theme === "dark" || theme === "light") {
      document.documentElement.setAttribute("data-theme", theme);
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }

  function toggleTheme() {
    var current = document.documentElement.getAttribute("data-theme");
    var prefersDark = global.matchMedia && global.matchMedia("(prefers-color-scheme: dark)").matches;
    var isDark = current === "dark" || (!current && prefersDark);
    var next = isDark ? "light" : "dark";
    STORE.setTheme(next);
    applyTheme(next);
  }

  /* Navigation */
  function setView(view) {
    state.view = view;
    $("tabLost").setAttribute("aria-selected", String(view === "lost"));
    $("tabFound").setAttribute("aria-selected", String(view === "found"));
    $("btnManagerNav").setAttribute("aria-pressed", String(view === "manager"));

    $("panelLost").hidden = view !== "lost";
    $("panelFound").hidden = view !== "found";
    $("panelManager").hidden = view !== "manager";

    if (view === "manager") {
      renderManagerView();
    } else if (view === "lost") {
      renderLostView();
    }
  }

  /* Stats */
  function updateStats() {
    var items = STORE.getItems();
    var available = items.filter(function (i) { return i.status === "available"; }).length;
    var pendingValidation = items.filter(function (i) { return i.status === "recovery_pending"; }).length;
    $("statAvailable").textContent = String(available);
    $("statPendingValidation").textContent = String(pendingValidation);
    $("statPlaces").textContent = String(Object.keys(DATA.PLACES).length);
  }

  /* Category Chips */
  function renderCategoryChips() {
    var activeCat = $("filterCategory").value;
    var html = '<button type="button" class="chip' + (!activeCat ? " active" : "") + '" data-cat="">Toutes</button>';
    DATA.CATEGORIES.forEach(function (cat) {
      var isActive = activeCat === cat.id;
      html += '<button type="button" class="chip' + (isActive ? " active" : "") + '" data-cat="' + escapeHtml(cat.id) + '">' + escapeHtml(cat.label) + "</button>";
    });
    $("categoryChips").innerHTML = html;
  }

  /* Lost Items View */
  function renderLostView() {
    updateStats();
    renderCategoryChips();

    var city = $("filterCity").value;
    var placeId = $("filterPlace").value;
    var catId = $("filterCategory").value;
    var statusFilter = $("filterStatus").value;
    var query = $("filterQuery").value.trim().toLowerCase();

    var hasCustomFilters = Boolean(placeId || catId || query || statusFilter !== "all");
    $("btnResetFilters").hidden = !hasCustomFilters;

    var selectedPlace = placeId ? getPlace(placeId) : null;
    if (selectedPlace) {
      $("selectedPlaceHint").hidden = false;
      $("selectedPlaceHint").textContent = selectedPlace.type + " · " + selectedPlace.address;
    } else {
      $("selectedPlaceHint").hidden = true;
    }

    var filtered = STORE.getItems().filter(function (item) {
      var place = getPlace(item.placeId);
      if (!place || place.city !== city) return false;
      if (placeId && item.placeId !== placeId) return false;
      if (catId && item.category !== catId) return false;

      if (statusFilter === "available" && item.status !== "available") return false;
      if (statusFilter === "recovery_pending" && item.status !== "recovery_pending") return false;

      if (query) {
        var cat = getCategory(item.category);
        var haystack = [item.title, item.description, item.spot, cat.label, place.name].join(" ").toLowerCase();
        if (haystack.indexOf(query) === -1) return false;
      }
      return true;
    });

    $("resultsCount").textContent =
      filtered.length === 0
        ? "Aucun objet trouvé à " + city + " avec ces critères"
        : filtered.length + (filtered.length > 1 ? " objets affichés à " : " objet affiché à ") + city;

    if (!filtered.length) {
      $("itemsList").innerHTML =
        '<div class="empty-state">' +
        "<h3>Aucun objet ne correspond à votre recherche</h3>" +
        "<p>Essayez d’élargir à « Tous les lieux » ou vérifiez dans la catégorie « Autre ».</p>" +
        '<button type="button" class="btn btn-secondary btn-sm" id="btnEmptyReset">Afficher tous les objets de ' + escapeHtml(city) + "</button>" +
        "</div>";
      return;
    }

    $("itemsList").innerHTML = filtered.map(function (item) {
      var cat = getCategory(item.category);
      var place = getPlace(item.placeId);
      var status = getStatusMeta(item);
      return (
        '<button type="button" class="item-card" data-item-id="' + escapeHtml(item.id) + '">' +
          '<div class="item-thumb">' + renderPublicThumbHtml(item, 38, false) + "</div>" +
          '<div class="item-body">' +
            '<div class="item-top">' +
              '<span class="cat-pill">' + escapeHtml(cat.label) + "</span>" +
              '<span class="item-age">' + escapeHtml(formatRelativeTime(item.createdAt)) + "</span>" +
            "</div>" +
            '<h3 class="item-title">' + escapeHtml(item.title) + "</h3>" +
            '<p class="item-desc">' + escapeHtml(item.description) + "</p>" +
            '<div class="item-footer">' +
              '<span class="item-place">' + escapeHtml(place ? place.name : "") + "</span>" +
              '<span class="badge ' + status.cls + '">' + escapeHtml(status.label) + "</span>" +
            "</div>" +
          "</div>" +
        "</button>"
      );
    }).join("");
  }

  /* Place preview helper */
  function renderPlacePreview(containerEl, placeId) {
    var place = getPlace(placeId);
    if (!place) {
      containerEl.hidden = true;
      containerEl.innerHTML = "";
      return;
    }
    containerEl.hidden = false;
    containerEl.innerHTML =
      "<strong>" + escapeHtml(place.name) + " · " + escapeHtml(place.type) + "</strong>" +
      "<span>" + escapeHtml(place.address) + "</span>" +
      "<span>" + escapeHtml(place.how) + "</span>";
  }

  /* Quick Assist Chips & Local Photo Color Analysis */
  function renderQuickAssistChips() {
    $("quickColorChips").innerHTML = DATA.QUICK_COLORS.map(function (color) {
      var active = state.selectedColor === color;
      return '<button type="button" class="chip' + (active ? " active" : "") + '" data-quick-color="' + escapeHtml(color) + '">' + escapeHtml(color) + "</button>";
    }).join("");

    $("quickTraitChips").innerHTML = DATA.QUICK_TRAITS.map(function (trait) {
      var active = state.selectedTraits.indexOf(trait) !== -1;
      return '<button type="button" class="chip' + (active ? " active" : "") + '" data-quick-trait="' + escapeHtml(trait) + '">' + escapeHtml(trait) + "</button>";
    }).join("");
  }

  function buildAutoDescription() {
    var cat = getCategory($("foundCategory").value);
    var parts = [cat.label];
    if (state.selectedColor) parts.push(state.selectedColor);
    if (state.selectedTraits.length) {
      parts = parts.concat(state.selectedTraits);
    }
    var summary = parts.join(" · ");
    var spot = $("foundSpot").value.trim();
    if (spot) {
      summary += ". Trouvé vers : " + spot + ".";
    } else {
      summary += ".";
    }
    return summary;
  }

  function syncAutoDescription(force) {
    if (!state.descriptionEditedManually || force) {
      $("foundDescription").value = buildAutoDescription();
    }
  }

  function detectDominantColorFromCanvas(canvas) {
    var ctx = canvas.getContext("2d");
    var w = canvas.width;
    var h = canvas.height;
    var startX = Math.floor(w * 0.2);
    var startY = Math.floor(h * 0.2);
    var sampleW = Math.max(1, Math.floor(w * 0.6));
    var sampleH = Math.max(1, Math.floor(h * 0.6));
    var data = ctx.getImageData(startX, startY, sampleW, sampleH).data;

    var buckets = {
      "Noir": 0,
      "Blanc": 0,
      "Gris / Argenté": 0,
      "Bleu": 0,
      "Vert": 0,
      "Rouge": 0,
      "Beige / Marron": 0,
      "Jaune / Doré": 0
    };

    for (var i = 0; i < data.length; i += 16) {
      var r = data[i];
      var g = data[i + 1];
      var b = data[i + 2];
      var max = Math.max(r, g, b);
      var min = Math.min(r, g, b);
      var sat = max === 0 ? 0 : (max - min) / max;
      var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      if (sat < 0.16) {
        if (lum < 0.22) buckets["Noir"] += 1;
        else if (lum > 0.82) buckets["Blanc"] += 1;
        else buckets["Gris / Argenté"] += 1;
        continue;
      }

      if (r >= g && r >= b) {
        if (g > 150 && b < 110) buckets["Jaune / Doré"] += 1.2;
        else if (g > 90 && lum < 0.65) buckets["Beige / Marron"] += 1.1;
        else buckets["Rouge"] += 1.2;
      } else if (g >= r && g >= b) {
        buckets["Vert"] += 1.2;
      } else {
        buckets["Bleu"] += 1.2;
      }
    }

    var bestColor = "Gris / Argenté";
    var bestScore = -1;
    Object.keys(buckets).forEach(function (k) {
      if (buckets[k] > bestScore) {
        bestScore = buckets[k];
        bestColor = k;
      }
    });
    return bestColor;
  }

  function analyzeUploadedPhoto(canvas, dataUrl) {
    var aiEndpoint = STORE.getAiEndpoint();
    if (aiEndpoint) {
      $("photoAnalysisStatus").hidden = false;
      $("photoAnalysisStatus").textContent = "Analyse IA de la photo en cours…";
      fetch(aiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUrl })
      })
        .then(function (res) { return res.json(); })
        .then(function (result) {
          if (result && result.title && !$("foundTitle").value.trim()) {
            $("foundTitle").value = result.title;
          }
          if (result && result.description) {
            $("foundDescription").value = result.description;
          }
          $("photoAnalysisStatus").textContent = "Description générée automatiquement par l’IA (photo gardée privée).";
        })
        .catch(function () {
          applyLocalPhotoAnalysis(canvas);
        });
      return;
    }
    applyLocalPhotoAnalysis(canvas);
  }

  function applyLocalPhotoAnalysis(canvas) {
    var detectedColor = detectDominantColorFromCanvas(canvas);
    state.selectedColor = detectedColor;
    renderQuickAssistChips();
    state.descriptionEditedManually = false;
    syncAutoDescription(true);

    $("photoAnalysisStatus").hidden = false;
    $("photoAnalysisStatus").textContent =
      "Analyse automatique : couleur dominante « " + detectedColor + " » détectée et fiche pré-remplie (photo gardée confidentielle).";
  }

  /* Found Form */
  function handleImageFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      showToast("Veuillez sélectionner un fichier image valide.");
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var maxSide = 800;
        var ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        state.photoData = canvas.toDataURL("image/jpeg", 0.72);
        $("photoPreviewImg").src = state.photoData;
        $("photoPlaceholder").hidden = true;
        $("photoPreview").hidden = false;
        analyzeUploadedPhoto(canvas, state.photoData);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function clearPhoto() {
    state.photoData = null;
    $("photoInput").value = "";
    $("photoPreviewImg").removeAttribute("src");
    $("photoPlaceholder").hidden = false;
    $("photoPreview").hidden = true;
    $("photoAnalysisStatus").hidden = true;
    $("photoAnalysisStatus").textContent = "";
  }

  function resetFoundForm() {
    $("foundForm").reset();
    clearPhoto();
    state.selectedColor = "";
    state.selectedTraits = [];
    state.descriptionEditedManually = false;
    renderQuickAssistChips();
    syncAutoDescription(true);
    populatePlaceSelect($("foundPlace"), $("foundCity").value, null);
    renderPlacePreview($("foundPlacePreview"), $("foundPlace").value);
    $("foundFormError").hidden = true;
    $("foundFormWrap").hidden = false;
    $("foundSuccess").hidden = true;
  }

  function submitFoundForm(event) {
    event.preventDefault();
    var category = $("foundCategory").value;
    var catLabel = getCategory(category).label;
    var title = $("foundTitle").value.trim() || (catLabel + (state.selectedColor ? " (" + state.selectedColor.toLowerCase() + ")" : ""));
    var description = $("foundDescription").value.trim() || buildAutoDescription();
    var city = $("foundCity").value;
    var placeId = $("foundPlace").value;
    var by = $("foundBy").value.trim();
    var spot = $("foundSpot").value.trim();
    var depositMode = $("foundForm").querySelector('input[name="depositMode"]:checked').value;

    var errorEl = $("foundFormError");
    errorEl.hidden = true;
    var submitBtn = $("foundForm").querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    STORE.addItem({
      title: title,
      category: category,
      placeId: placeId,
      description: description,
      spot: spot,
      by: by,
      depositMode: depositMode,
      image: state.photoData
    }).then(function () {
      $("filterCity").value = city;
      populatePlaceSelect($("filterPlace"), city, "Tous les lieux de " + city);
      $("filterStatus").value = "all";
      updateStats();

      var place = getPlace(placeId);
      $("foundSuccessMsg").textContent =
        "Merci ! Votre annonce est en ligne pour « " + (place ? place.name : "") + " ». Vous n’avez plus rien à faire ensuite : la photo reste confidentielle.";

      $("foundFormWrap").hidden = true;
      $("foundSuccess").hidden = false;
      showToast("Annonce publiée !");
    }).catch(function () {
      errorEl.textContent = "Impossible d’enregistrer l’annonce pour le moment. Réessayez.";
      errorEl.hidden = false;
    }).finally(function () {
      submitBtn.disabled = false;
    });
  }

  /* Item Detail Modal */
  function renderDialogThread(item) {
    var messages = STORE.getMessages(item.id);
    if (!messages.length) {
      $("dlgThread").innerHTML = "";
      return;
    }
    $("dlgThread").innerHTML = messages.map(function (m) {
      var targetLabel = m.target === "place" ? "Au lieu de dépôt" : "À " + (item.by || "la personne qui l’a trouvé");
      return (
        '<div class="thread-msg">' +
          '<div class="thread-msg-head">' +
            "<strong>" + escapeHtml(targetLabel) + "</strong>" +
            "<span>" + escapeHtml(formatClock(m.createdAt)) + "</span>" +
          "</div>" +
          "<div>" + escapeHtml(m.text) + "</div>" +
        "</div>"
      );
    }).join("");
  }

  function setMessageTarget(target) {
    state.messageTarget = target;
    $("btnRecipientPlace").classList.toggle("active", target === "place");
    $("btnRecipientFinder").classList.toggle("active", target === "finder");
    $("dlgMessageInput").placeholder = target === "place"
      ? "Bonjour, je souhaite vérifier si cet objet est bien au point de dépôt…"
      : "Bonjour, je pense que cet objet m’appartient. Voici un détail supplémentaire…";
  }

  function renderClaimBox(item) {
    $("dlgClaimError").hidden = true;
    if (item.status === "recovery_pending") {
      $("dlgClaimForm").hidden = true;
      $("dlgClaimPendingBanner").hidden = false;
      $("dlgClaimPendingBanner").textContent =
        "Récupération déjà signalée" +
        (item.claimedBy ? " (" + item.claimedBy + ")" : "") +
        " — En attente de validation par le lieu de dépôt pour supprimer l’annonce.";
    } else {
      $("dlgClaimPendingBanner").hidden = true;
      $("dlgClaimForm").hidden = false;
      $("dlgClaimEmail").value = "";
    }
  }

  function openItemDialog(itemId) {
    var items = STORE.getItems();
    var item = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === itemId) {
        item = items[i];
        break;
      }
    }
    if (!item) return;

    state.activeItemId = item.id;
    var cat = getCategory(item.category);
    var place = getPlace(item.placeId);
    var status = getStatusMeta(item);

    $("dlgCategory").textContent = cat.label;
    $("dlgStatusBadge").className = "badge " + status.cls;
    $("dlgStatusBadge").textContent = status.label;

    $("dlgMedia").innerHTML = renderPublicThumbHtml(item, 52, true);
    $("dlgTitle").textContent = item.title;
    $("dlgMeta").textContent =
      (place ? place.name : "") +
      " · " + formatRelativeTime(item.createdAt) +
      (item.spot ? " · " + item.spot : "") +
      (item.by ? " · Publié par " + item.by : "");
    $("dlgDesc").textContent = item.description;

    if (place) {
      $("dlgPlaceName").textContent = place.name;
      $("dlgPlaceAddress").textContent = place.address;
      $("dlgPlaceHow").textContent = item.depositMode === "keeper"
        ? "L’objet est actuellement conservé par la personne qui l’a trouvé. Utilisez la messagerie ci-dessous pour organiser la remise."
        : place.how;
    }

    renderClaimBox(item);

    $("btnRecipientFinder").textContent = item.by
      ? "Écrire à " + item.by + " (trouveur)"
      : "Personne ayant trouvé l’objet";

    setMessageTarget(item.depositMode === "keeper" ? "finder" : "place");
    $("dlgMessageInput").value = "";
    $("dlgMessageStatus").textContent = "";
    renderDialogThread(item);

    $("itemDialog").showModal();

    STORE.fetchMessages(item.id).then(function () {
      if (state.activeItemId === item.id) {
        renderDialogThread(item);
      }
    });
  }

  function isValidUboEmail(email) {
    var clean = email.trim().toLowerCase();
    return /^[^\s@]+@(etudiant\.)?univ-brest\.fr$/.test(clean);
  }

  function submitClaimRecovery(event) {
    event.preventDefault();
    var email = $("dlgClaimEmail").value.trim().toLowerCase();
    var errorEl = $("dlgClaimError");

    if (!isValidUboEmail(email)) {
      errorEl.textContent = "Entrez une adresse UBO valide (@etudiant.univ-brest.fr ou @univ-brest.fr).";
      errorEl.hidden = false;
      $("dlgClaimEmail").focus();
      return;
    }

    var item = STORE.getItems().filter(function (x) { return x.id === state.activeItemId; })[0];
    if (!item) return;

    errorEl.hidden = true;
    STORE.updateItem(item.id, {
      status: "recovery_pending",
      claimedBy: email,
      claimedAt: Date.now()
    }).then(function () {
      var updated = STORE.getItems().filter(function (x) { return x.id === item.id; })[0];
      if (updated) {
        var status = getStatusMeta(updated);
        $("dlgStatusBadge").className = "badge " + status.cls;
        $("dlgStatusBadge").textContent = status.label;
        renderClaimBox(updated);
      }
      renderLostView();
      showToast("Récupération signalée au lieu de dépôt");
    });
  }

  function submitDialogMessage(event) {
    event.preventDefault();
    var text = $("dlgMessageInput").value.trim();
    if (!text) {
      $("dlgMessageStatus").textContent = "Écrivez un court message avant d’envoyer.";
      $("dlgMessageInput").focus();
      return;
    }

    var item = STORE.getItems().filter(function (x) { return x.id === state.activeItemId; })[0];
    if (!item) return;

    STORE.addMessage(item.id, state.messageTarget, text).then(function () {
      $("dlgMessageInput").value = "";
      $("dlgMessageStatus").textContent = STORE.isCloudEnabled()
        ? "Message envoyé et sauvegardé dans la base partagée."
        : "Message enregistré et transmis (démonstration locale).";
      renderDialogThread(item);
      showToast("Message envoyé");
    });
  }

  /* Validation des retraits (Lieu de dépôt) */
  function renderManagerView() {
    var city = $("mgrCity").value;
    var placeId = $("mgrPlace").value;
    renderPlacePreview($("mgrPlaceInfo"), placeId);

    var filteredItems = STORE.getItems().filter(function (i) {
      var p = getPlace(i.placeId);
      if (!p || p.city !== city) return false;
      if (placeId && i.placeId !== placeId) return false;
      return true;
    });

    filteredItems.sort(function (a, b) {
      if (a.status === "recovery_pending" && b.status !== "recovery_pending") return -1;
      if (a.status !== "recovery_pending" && b.status === "recovery_pending") return 1;
      return b.createdAt - a.createdAt;
    });

    var pendingCount = filteredItems.filter(function (i) { return i.status === "recovery_pending"; }).length;
    var availableCount = filteredItems.filter(function (i) { return i.status === "available"; }).length;

    $("mgrStats").innerHTML =
      '<span class="mgr-stat-pill">' + pendingCount + " retrait(s) à valider</span>" +
      '<span class="mgr-stat-pill">' + availableCount + " objet(s) disponibles</span>";

    if (!filteredItems.length) {
      $("mgrList").innerHTML =
        '<div class="empty-state">' +
        "<h3>Aucun objet pour cette sélection</h3>" +
        "<p>Les objets publiés et les demandes de validation apparaîtront ici.</p>" +
        "</div>";
      return;
    }

    $("mgrList").innerHTML = filteredItems.map(function (item) {
      var status = getStatusMeta(item);
      var cat = getCategory(item.category);
      var place = getPlace(item.placeId);
      var isPending = item.status === "recovery_pending";
      return (
        '<article class="mgr-item" data-mgr-id="' + escapeHtml(item.id) + '">' +
          '<div class="mgr-thumb">' + renderVerificationThumbHtml(item, 30) + "</div>" +
          '<div class="mgr-info">' +
            '<div class="item-top" style="justify-content:flex-start;margin-bottom:4px">' +
              '<span class="cat-pill">' + escapeHtml(cat.label) + "</span>" +
              '<span class="badge ' + status.cls + '">' + escapeHtml(status.label) + "</span>" +
            "</div>" +
            "<h3>" + escapeHtml(item.title) + "</h3>" +
            "<p>" + escapeHtml(item.description) + "</p>" +
            '<p class="muted">' + escapeHtml(place ? place.name : "") + " · " + escapeHtml(formatRelativeTime(item.createdAt)) +
              (item.by ? " · Publié par " + escapeHtml(item.by) : "") +
            "</p>" +
            (isPending
              ? '<span class="mgr-claim-tag">Récupération déclarée par : ' + escapeHtml(item.claimedBy || "Étudiant UBO") + "</span>"
              : "") +
          "</div>" +
          '<div class="mgr-actions">' +
            (isPending
              ? '<button type="button" class="btn btn-primary btn-sm" data-mgr-action="approve-delete">Valider et supprimer l’annonce</button>' +
                '<button type="button" class="btn btn-secondary btn-sm" data-mgr-action="reject">Refuser (remettre en ligne)</button>'
              : '<button type="button" class="btn btn-secondary btn-sm" data-mgr-action="approve-delete">Retirer l’annonce</button>') +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  /* Initialization */
  function initSelects() {
    var cityOptions = DATA.CITIES.map(function (c) { return { value: c, label: c }; });
    var catOptions = DATA.CATEGORIES.map(function (c) { return { value: c.id, label: c.label }; });

    $("filterCity").innerHTML = renderSelectOptions(cityOptions);
    $("foundCity").innerHTML = renderSelectOptions(cityOptions);
    $("mgrCity").innerHTML = renderSelectOptions(cityOptions);

    $("filterCategory").innerHTML = renderSelectOptions(catOptions, { value: "", label: "Toutes catégories" });
    $("foundCategory").innerHTML = renderSelectOptions(catOptions);

    populatePlaceSelect($("filterPlace"), $("filterCity").value, "Tous les lieux de " + $("filterCity").value);
    populatePlaceSelect($("foundPlace"), $("foundCity").value, null);
    populatePlaceSelect($("mgrPlace"), $("mgrCity").value, "Tous les lieux de " + $("mgrCity").value);

    renderPlacePreview($("foundPlacePreview"), $("foundPlace").value);
    renderQuickAssistChips();
    syncAutoDescription(true);
  }

  function bindEvents() {
    $("btnTheme").addEventListener("click", toggleTheme);

    $("brandHome").addEventListener("click", function (e) {
      e.preventDefault();
      setView("lost");
    });

    $("tabLost").addEventListener("click", function () { setView("lost"); });
    $("tabFound").addEventListener("click", function () { setView("found"); });
    $("btnManagerNav").addEventListener("click", function () {
      setView(state.view === "manager" ? "lost" : "manager");
    });
    $("btnOpenManagerFooter").addEventListener("click", function () { setView("manager"); });
    $("btnBackToSearch").addEventListener("click", function () { setView("lost"); });

    $("filterCity").addEventListener("change", function () {
      populatePlaceSelect($("filterPlace"), this.value, "Tous les lieux de " + this.value);
      renderLostView();
    });
    $("filterPlace").addEventListener("change", renderLostView);
    $("filterCategory").addEventListener("change", renderLostView);
    $("filterStatus").addEventListener("change", renderLostView);
    $("filterQuery").addEventListener("input", renderLostView);

    $("categoryChips").addEventListener("click", function (e) {
      var chip = e.target.closest("[data-cat]");
      if (!chip) return;
      $("filterCategory").value = chip.getAttribute("data-cat");
      renderLostView();
    });

    function resetSearchFilters() {
      $("filterPlace").value = "";
      $("filterCategory").value = "";
      $("filterStatus").value = "all";
      $("filterQuery").value = "";
      renderLostView();
    }

    $("btnResetFilters").addEventListener("click", resetSearchFilters);
    $("itemsList").addEventListener("click", function (e) {
      if (e.target.id === "btnEmptyReset") {
        resetSearchFilters();
        return;
      }
      var card = e.target.closest("[data-item-id]");
      if (card) {
        openItemDialog(card.getAttribute("data-item-id"));
      }
    });

    /* Found form & quick-assist events */
    $("foundCategory").addEventListener("change", function () { syncAutoDescription(false); });
    $("foundSpot").addEventListener("input", function () { syncAutoDescription(false); });
    $("foundDescription").addEventListener("input", function () {
      state.descriptionEditedManually = this.value.trim().length > 0;
    });

    $("quickColorChips").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-quick-color]");
      if (!btn) return;
      var color = btn.getAttribute("data-quick-color");
      state.selectedColor = state.selectedColor === color ? "" : color;
      renderQuickAssistChips();
      syncAutoDescription(true);
    });

    $("quickTraitChips").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-quick-trait]");
      if (!btn) return;
      var trait = btn.getAttribute("data-quick-trait");
      var idx = state.selectedTraits.indexOf(trait);
      if (idx === -1) state.selectedTraits.push(trait);
      else state.selectedTraits.splice(idx, 1);
      renderQuickAssistChips();
      syncAutoDescription(true);
    });

    $("foundCity").addEventListener("change", function () {
      populatePlaceSelect($("foundPlace"), this.value, null);
      renderPlacePreview($("foundPlacePreview"), $("foundPlace").value);
    });
    $("foundPlace").addEventListener("change", function () {
      renderPlacePreview($("foundPlacePreview"), this.value);
    });

    $("photoInput").addEventListener("change", function (e) {
      if (e.target.files && e.target.files[0]) {
        handleImageFile(e.target.files[0]);
      }
    });

    var dropzone = $("photoDropzone");
    dropzone.addEventListener("dragover", function (e) {
      e.preventDefault();
      dropzone.classList.add("dragover");
    });
    dropzone.addEventListener("dragleave", function () {
      dropzone.classList.remove("dragover");
    });
    dropzone.addEventListener("drop", function (e) {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleImageFile(e.dataTransfer.files[0]);
      }
    });

    $("btnRemovePhoto").addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      clearPhoto();
    });

    $("foundForm").addEventListener("submit", submitFoundForm);
    $("btnPublishAnother").addEventListener("click", resetFoundForm);
    $("btnSeePublished").addEventListener("click", function () {
      resetFoundForm();
      setView("lost");
    });

    /* Dialog events */
    $("dlgClose").addEventListener("click", function () { $("itemDialog").close(); });
    $("itemDialog").addEventListener("click", function (e) {
      if (e.target === $("itemDialog")) $("itemDialog").close();
    });
    $("btnRecipientPlace").addEventListener("click", function () { setMessageTarget("place"); });
    $("btnRecipientFinder").addEventListener("click", function () { setMessageTarget("finder"); });
    $("dlgClaimForm").addEventListener("submit", submitClaimRecovery);
    $("dlgMessageForm").addEventListener("submit", submitDialogMessage);

    /* Manager / Validation events */
    $("mgrCity").addEventListener("change", function () {
      populatePlaceSelect($("mgrPlace"), this.value, "Tous les lieux de " + this.value);
      renderManagerView();
    });
    $("mgrPlace").addEventListener("change", renderManagerView);
    $("mgrList").addEventListener("click", function (e) {
      var card = e.target.closest("[data-mgr-id]");
      if (!card) return;
      var itemId = card.getAttribute("data-mgr-id");

      var actionBtn = e.target.closest("[data-mgr-action]");
      if (!actionBtn) return;
      var action = actionBtn.getAttribute("data-mgr-action");

      if (action === "approve-delete") {
        STORE.removeItem(itemId).then(function () {
          updateStats();
          renderManagerView();
          showToast("Retrait validé — annonce supprimée");
        });
      } else if (action === "reject") {
        STORE.updateItem(itemId, {
          status: "available",
          claimedBy: "",
          claimedAt: null
        }).then(function () {
          updateStats();
          renderManagerView();
          showToast("Annonce remise en ligne");
        });
      }
    });

    /* Share Demo dialog */
    $("btnShareDemo").addEventListener("click", openShareDialog);
    $("btnOpenShareFooter").addEventListener("click", openShareDialog);
    $("shareClose").addEventListener("click", function () { $("shareDialog").close(); });
    $("shareDialog").addEventListener("click", function (e) {
      if (e.target === $("shareDialog")) $("shareDialog").close();
    });
    $("shareLinksList").addEventListener("click", function (e) {
      var copyBtn = e.target.closest("[data-copy-url]");
      if (!copyBtn) return;
      copyText(copyBtn.getAttribute("data-copy-url"));
    });

    /* Reset Demo */
    $("btnResetDemo").addEventListener("click", function () {
      STORE.resetDemo().then(function () {
        updateStats();
        if (state.view === "manager") {
          renderManagerView();
        } else {
          renderLostView();
        }
        showToast("Données de démonstration réinitialisées");
      });
    });
  }

  function buildDemoUrl(params) {
    var base = global.location.href.split("?")[0].split("#")[0];
    var qs = new URLSearchParams();
    Object.keys(params).forEach(function (k) {
      if (params[k]) qs.set(k, params[k]);
    });
    var query = qs.toString();
    return query ? base + "?" + query : base;
  }

  function copyText(text) {
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      global.navigator.clipboard.writeText(text).then(function () {
        showToast("Lien copié dans le presse-papiers");
      }).catch(function () {
        showToast("Sélectionnez le lien pour le copier");
      });
      return;
    }
    showToast("Sélectionnez le lien pour le copier");
  }

  function openShareDialog() {
    var isCloud = STORE.isCloudEnabled();
    var isFile = global.location.protocol === "file:";
    $("shareModeBadge").textContent = isCloud ? "Base en ligne active" : "Mode démo locale";

    if (isFile) {
      $("shareIntro").textContent =
        "Vous ouvrez actuellement Kavet en local (file://). Une fois mise en ligne sur GitHub Pages ou Netlify Drop, ces liens permettent à n’importe qui de tester chaque parcours :";
    } else {
      $("shareIntro").textContent =
        "Envoyez l’un de ces liens directs pour faire tester un parcours précis sans rien installer :";
    }

    var links = [
      {
        title: "1. Vue étudiant — Recherche sur Brest & Plouzané",
        desc: "Ouvre directement l’onglet « J’ai perdu un objet » sur Brest (incluant Plouzané).",
        url: buildDemoUrl({ view: "lost", city: "Brest" })
      },
      {
        title: "2. Dépôt rapide — QR Code sur campus",
        desc: "Ouvre directement le formulaire « J’ai trouvé un objet » avec description automatique.",
        url: buildDemoUrl({ view: "found", city: "Brest" })
      },
      {
        title: "3. Validation des retraits (Lieu de dépôt)",
        desc: "Ouvre l’espace où le lieu de dépôt valide les retraits et supprime les annonces.",
        url: buildDemoUrl({ view: "manager", city: "Brest" })
      },
      {
        title: "4. Exemple de fiche objet + déclaration de retrait",
        desc: "Ouvre directement une fiche objet sur le campus Le Bouguen.",
        url: buildDemoUrl({ view: "lost", city: "Brest", item: "item-101" })
      }
    ];

    $("shareLinksList").innerHTML = links.map(function (entry) {
      return (
        '<div class="share-link-card">' +
          "<strong>" + escapeHtml(entry.title) + "</strong>" +
          "<small>" + escapeHtml(entry.desc) + "</small>" +
          '<div class="share-link-row">' +
            '<input type="text" readonly value="' + escapeHtml(entry.url) + '" aria-label="' + escapeHtml(entry.title) + '">' +
            '<button type="button" class="btn btn-secondary btn-sm" data-copy-url="' + escapeHtml(entry.url) + '">Copier</button>' +
            '<a class="btn btn-secondary btn-sm" href="' + escapeHtml(entry.url) + '" target="_blank" rel="noopener">Ouvrir</a>' +
          "</div>" +
        "</div>"
      );
    }).join("");

    $("shareCloudHint").innerHTML = isCloud
      ? "<strong>Base de données partagée connectée</strong><p class='muted small-text'>Tous les testeurs voient en direct les objets publiés et les validations de retrait.</p>"
      : "<strong>Base de données partagée (optionnelle)</strong><p class='muted small-text'>En mode démo locale, chaque testeur voit ses propres ajouts dans son navigateur. Pour partager les mêmes annonces entre tous les utilisateurs, renseignez un projet gratuit Supabase dans <code>js/config.js</code>.</p>";

    $("shareDialog").showModal();
  }

  function updateStorageModeUi() {
    $("storageModeLabel").textContent = STORE.isCloudEnabled()
      ? "Base de données en ligne partagée (Supabase)."
      : "Mode démo locale (navigateur).";
  }

  function applyUrlParams() {
    var params = new URLSearchParams(global.location.search);
    var city = params.get("city");
    var place = params.get("place");
    var view = params.get("view");
    var itemId = params.get("item");

    if (city && DATA.CITIES.indexOf(city) !== -1) {
      $("filterCity").value = city;
      populatePlaceSelect($("filterPlace"), city, "Tous les lieux de " + city);
      $("foundCity").value = city;
      populatePlaceSelect($("foundPlace"), city, null);
      renderPlacePreview($("foundPlacePreview"), $("foundPlace").value);
      $("mgrCity").value = city;
      populatePlaceSelect($("mgrPlace"), city, "Tous les lieux de " + city);
    }

    if (place && getPlace(place)) {
      var p = getPlace(place);
      if (p.city === $("filterCity").value) {
        $("filterPlace").value = place;
      }
      if (p.city === $("foundCity").value) {
        $("foundPlace").value = place;
        renderPlacePreview($("foundPlacePreview"), place);
      }
      if (p.city === $("mgrCity").value) {
        $("mgrPlace").value = place;
      }
    }

    if (view === "found" || view === "manager" || view === "lost") {
      updateStats();
      setView(view);
    } else {
      renderLostView();
    }

    if (itemId) {
      openItemDialog(itemId);
    }
  }

  function init() {
    applyTheme(STORE.getTheme());
    initSelects();
    bindEvents();
    STORE.init().then(function () {
      updateStorageModeUi();
      applyUrlParams();
    });
  }

  init();
})(window);
