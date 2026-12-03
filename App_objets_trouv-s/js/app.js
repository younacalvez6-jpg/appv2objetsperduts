(function (global) {
  "use strict";

  var DATA = global.RETROUVE_DATA;
  var STORE = global.RetrouveStore;

  var state = {
    view: "lost", // "lost" | "found" | "manager"
    activeItemId: null,
    messageTarget: "place", // "place" | "finder"
    photoData: null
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
    if (item.status === "confirmed") {
      return {
        cls: "confirmed",
        label: "Confirmé en lieu de dépôt"
      };
    }
    if (item.status === "recovered") {
      return {
        cls: "recovered",
        label: "Récupéré par son propriétaire"
      };
    }
    if (item.depositMode === "keeper") {
      return {
        cls: "pending",
        label: "Conservé par le trouveur"
      };
    }
    return {
      cls: "pending",
      label: "Dépôt à confirmer par le lieu"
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

  function renderThumbHtml(item, size) {
    var cat = getCategory(item.category);
    if (item.image) {
      return '<img src="' + item.image + '" alt="' + escapeHtml(item.title) + '">';
    }
    return (
      '<div class="thumb-placeholder">' +
      renderCategorySvg(cat, size || 36) +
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
    var available = items.filter(function (i) { return i.status !== "recovered"; }).length;
    var confirmed = items.filter(function (i) { return i.status === "confirmed"; }).length;
    $("statAvailable").textContent = String(available);
    $("statConfirmed").textContent = String(confirmed);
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

    var hasCustomFilters = Boolean(placeId || catId || query || statusFilter !== "active");
    $("btnResetFilters").hidden = !hasCustomFilters;

    var selectedPlace = placeId ? getPlace(placeId) : null;
    if (selectedPlace) {
      $("selectedPlaceHint").hidden = false;
      $("selectedPlaceHint").textContent = selectedPlace.type + " · " + selectedPlace.hours;
    } else {
      $("selectedPlaceHint").hidden = true;
    }

    var filtered = STORE.getItems().filter(function (item) {
      var place = getPlace(item.placeId);
      if (!place || place.city !== city) return false;
      if (placeId && item.placeId !== placeId) return false;
      if (catId && item.category !== catId) return false;

      if (statusFilter === "active" && item.status === "recovered") return false;
      if (statusFilter === "confirmed" && item.status !== "confirmed") return false;
      if (statusFilter === "pending" && item.status !== "pending") return false;
      if (statusFilter === "recovered" && item.status !== "recovered") return false;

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
          '<div class="item-thumb">' + renderThumbHtml(item, 38) + "</div>" +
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
      containerEl.innerHTML = "";
      return;
    }
    containerEl.innerHTML =
      "<strong>" + escapeHtml(place.name) + " · " + escapeHtml(place.type) + "</strong>" +
      "<span>" + escapeHtml(place.address) + "</span>" +
      "<span>Horaires : " + escapeHtml(place.hours) + "</span>";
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
  }

  function resetFoundForm() {
    $("foundForm").reset();
    clearPhoto();
    populatePlaceSelect($("foundPlace"), $("foundCity").value, null);
    renderPlacePreview($("foundPlacePreview"), $("foundPlace").value);
    $("foundFormError").hidden = true;
    $("foundFormWrap").hidden = false;
    $("foundSuccess").hidden = true;
  }

  function submitFoundForm(event) {
    event.preventDefault();
    var title = $("foundTitle").value.trim();
    var category = $("foundCategory").value;
    var description = $("foundDescription").value.trim();
    var city = $("foundCity").value;
    var placeId = $("foundPlace").value;
    var by = $("foundBy").value.trim();
    var spot = $("foundSpot").value.trim();
    var depositMode = $("foundForm").querySelector('input[name="depositMode"]:checked').value;

    var errorEl = $("foundFormError");
    if (!title && !description) {
      errorEl.textContent = "Indiquez au moins le nom de l’objet et une brève description.";
      errorEl.hidden = false;
      $("foundTitle").focus();
      return;
    }
    if (!title) {
      errorEl.textContent = "Ajoutez un nom court pour identifier facilement l’objet.";
      errorEl.hidden = false;
      $("foundTitle").focus();
      return;
    }
    if (!description) {
      errorEl.textContent = "Ajoutez quelques détails (couleur, marque, endroit exact).";
      errorEl.hidden = false;
      $("foundDescription").focus();
      return;
    }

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
      $("filterStatus").value = "active";
      updateStats();

      var place = getPlace(placeId);
      $("foundSuccessMsg").textContent = depositMode === "desk"
        ? "Votre objet est publié pour « " + (place ? place.name : "") + " ». L’établissement pourra confirmer qu’il est bien arrivé à l’accueil."
        : "Votre objet est publié. Son propriétaire pourra vous écrire via la messagerie intégrée.";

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
      ? "Bonjour, je souhaite vérifier si cet objet est disponible à votre accueil…"
      : "Bonjour, je pense que cet objet m’appartient. Voici un détail supplémentaire…";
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

    $("dlgMedia").innerHTML = renderThumbHtml(item, 52);
    $("dlgTitle").textContent = item.title;
    $("dlgMeta").textContent =
      (place ? place.name : "") +
      " · " + formatRelativeTime(item.createdAt) +
      (item.spot ? " · " + item.spot : "") +
      (item.by ? " · Publié par " + item.by : "");
    $("dlgDesc").textContent = item.description;

    if (place) {
      $("dlgVerified").hidden = !place.verifiedPartner;
      $("dlgPlaceName").textContent = place.name;
      $("dlgPlaceAddress").textContent = place.address;
      $("dlgPlaceHours").textContent = "Horaires : " + place.hours;
      $("dlgPlaceHow").textContent = item.depositMode === "keeper"
        ? "L’objet est actuellement conservé par la personne qui l’a trouvé. Utilisez la messagerie ci-dessous pour organiser la remise (ou proposez un dépôt à " + place.name + ")."
        : place.how;
      $("dlgPlaceContacts").innerHTML =
        '<a href="mailto:' + escapeHtml(place.email) + '">' + escapeHtml(place.email) + "</a>" +
        '<a href="tel:' + escapeHtml(place.phone.replace(/\s+/g, "")) + '">' + escapeHtml(place.phone) + "</a>";
    }

    if (item.storageNote) {
      $("dlgStorageNote").hidden = false;
      $("dlgStorageNote").textContent = "Note du lieu : " + item.storageNote;
    } else {
      $("dlgStorageNote").hidden = true;
    }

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

  /* Manager / Establishment Space */
  function renderManagerView() {
    var placeId = $("mgrPlace").value;
    var place = getPlace(placeId);
    renderPlacePreview($("mgrPlaceInfo"), placeId);

    var placeItems = STORE.getItems().filter(function (i) { return i.placeId === placeId; });
    var pendingCount = placeItems.filter(function (i) { return i.status === "pending"; }).length;
    var confirmedCount = placeItems.filter(function (i) { return i.status === "confirmed"; }).length;
    var recoveredCount = placeItems.filter(function (i) { return i.status === "recovered"; }).length;

    $("mgrStats").innerHTML =
      '<span class="mgr-stat-pill">' + pendingCount + " à confirmer</span>" +
      '<span class="mgr-stat-pill">' + confirmedCount + " en attente de récupération</span>" +
      '<span class="mgr-stat-pill">' + recoveredCount + " restitué(s)</span>";

    if (!placeItems.length) {
      $("mgrList").innerHTML =
        '<div class="empty-state">' +
        "<h3>Aucun objet enregistré pour " + escapeHtml(place ? place.name : "ce lieu") + "</h3>" +
        "<p>Les objets publiés dans l’onglet « J’ai trouvé un objet » apparaîtront ici pour validation.</p>" +
        "</div>";
      return;
    }

    $("mgrList").innerHTML = placeItems.map(function (item) {
      var status = getStatusMeta(item);
      var cat = getCategory(item.category);
      return (
        '<article class="mgr-item" data-mgr-id="' + escapeHtml(item.id) + '">' +
          '<div class="mgr-thumb">' + renderThumbHtml(item, 30) + "</div>" +
          '<div class="mgr-info">' +
            '<div class="item-top" style="justify-content:flex-start;margin-bottom:4px">' +
              '<span class="cat-pill">' + escapeHtml(cat.label) + "</span>" +
              '<span class="badge ' + status.cls + '">' + escapeHtml(status.label) + "</span>" +
            "</div>" +
            "<h3>" + escapeHtml(item.title) + "</h3>" +
            "<p>" + escapeHtml(item.description) + "</p>" +
            '<p class="muted">' + escapeHtml(formatRelativeTime(item.createdAt)) +
              (item.by ? " · Déposé par " + escapeHtml(item.by) : "") +
            "</p>" +
            '<div class="mgr-note-row">' +
              '<input type="text" class="mgr-note-input" value="' + escapeHtml(item.storageNote || "") + '" placeholder="Emplacement interne (ex. Casier #4)">' +
              '<button type="button" class="btn btn-secondary btn-sm btn-save-note">Enregistrer</button>' +
            "</div>" +
          "</div>" +
          '<div class="mgr-actions">' +
            (item.status !== "confirmed"
              ? '<button type="button" class="btn btn-primary btn-sm" data-set-status="confirmed">Confirmer disponible</button>'
              : "") +
            (item.status !== "recovered"
              ? '<button type="button" class="btn btn-secondary btn-sm" data-set-status="recovered">Marquer récupéré</button>'
              : '<button type="button" class="btn btn-secondary btn-sm" data-set-status="confirmed">Remettre en attente</button>') +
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
    populatePlaceSelect($("mgrPlace"), $("mgrCity").value, null);

    renderPlacePreview($("foundPlacePreview"), $("foundPlace").value);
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
      $("filterStatus").value = "active";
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

    /* Found form events */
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
    $("dlgMessageForm").addEventListener("submit", submitDialogMessage);

    /* Manager events */
    $("mgrCity").addEventListener("change", function () {
      populatePlaceSelect($("mgrPlace"), this.value, null);
      renderManagerView();
    });
    $("mgrPlace").addEventListener("change", renderManagerView);
    $("mgrList").addEventListener("click", function (e) {
      var card = e.target.closest("[data-mgr-id]");
      if (!card) return;
      var itemId = card.getAttribute("data-mgr-id");

      var statusBtn = e.target.closest("[data-set-status]");
      if (statusBtn) {
        var nextStatus = statusBtn.getAttribute("data-set-status");
        STORE.updateItem(itemId, { status: nextStatus }).then(function () {
          updateStats();
          renderManagerView();
          showToast(
            nextStatus === "confirmed"
              ? "Objet confirmé disponible à l’accueil"
              : "Objet marqué comme récupéré"
          );
        });
        return;
      }

      if (e.target.closest(".btn-save-note")) {
        var noteInput = card.querySelector(".mgr-note-input");
        STORE.updateItem(itemId, { storageNote: noteInput.value.trim() }).then(function () {
          showToast("Emplacement enregistré");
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
      var url = copyBtn.getAttribute("data-copy-url");
      copyText(url);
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
        "Vous ouvrez actuellement l’application en local (file://). Une fois mise en ligne (GitHub Pages ou Netlify Drop), ces liens permettront à n’importe qui de tester chaque parcours directement dans son navigateur :";
    } else {
      $("shareIntro").textContent =
        "Envoyez l’un de ces liens directs pour faire tester un parcours précis sans rien installer :";
    }

    var links = [
      {
        title: "1. Démo complète — Recherche étudiant (Brest)",
        desc: "Ouvre directement l’onglet « J’ai perdu un objet » filtré sur Brest.",
        url: buildDemoUrl({ view: "lost", city: "Brest" })
      },
      {
        title: "2. Dépôt rapide — QR Code lieu ou affiche",
        desc: "Ouvre directement le formulaire « J’ai trouvé un objet ».",
        url: buildDemoUrl({ view: "found", city: "Brest" })
      },
      {
        title: "3. Démo partenaire — Espace BU Sciences",
        desc: "Ouvre l’interface établissement pour confirmer les objets reçus à l’accueil.",
        url: buildDemoUrl({ view: "manager", city: "Brest", place: "bu-sciences-brest" })
      },
      {
        title: "4. Exemple de fiche objet + messagerie",
        desc: "Ouvre directement la fiche du trousseau de clés à la BU Sciences.",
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
      ? "<strong>Base de données partagée connectée</strong><p class='muted small-text'>Tous les testeurs voient en direct les objets publiés et les confirmations des établissements.</p>"
      : "<strong>Base de données partagée (optionnelle)</strong><p class='muted small-text'>En mode démo locale, chaque testeur voit ses propres ajouts dans son navigateur. Pour partager les mêmes annonces entre tous les utilisateurs, renseignez un projet gratuit Supabase dans <code>js/config.js</code> (voir <code>README.md</code>).</p>";

    $("shareDialog").showModal();
  }

  function updateStorageModeUi() {
    $("storageModeLabel").textContent = STORE.isCloudEnabled()
      ? "Base de données en ligne partagée (Supabase)"
      : "Mode démo locale (données enregistrées dans votre navigateur)";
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
      populatePlaceSelect($("mgrPlace"), city, null);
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
