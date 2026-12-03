(function (global) {
  "use strict";

  var ITEMS_KEY = "kavet_items_v1";
  var MESSAGES_KEY = "kavet_messages_v1";
  var THEME_KEY = "kavet_theme_v1";

  var memoryItems = null;
  var memoryMessages = {};
  var activeMode = "local"; // "local" | "cloud"

  function getConfig() {
    var cfg = global.KAVET_CONFIG || global.RETROUVE_CONFIG || {};
    var url = (cfg.supabaseUrl || "").trim().replace(/\/+$/, "");
    var key = (cfg.supabaseAnonKey || "").trim();
    return {
      url: url,
      key: key,
      aiEndpoint: (cfg.aiDescribeEndpoint || "").trim(),
      enabled: Boolean(url && key)
    };
  }

  function safeRead(key, fallback) {
    try {
      var raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function cloneInitialItems() {
    var now = Date.now();
    return global.KAVET_DATA.INITIAL_ITEMS.map(function (item) {
      return {
        id: item.id,
        title: item.title,
        category: item.category,
        placeId: item.placeId,
        description: item.description,
        spot: item.spot || "",
        by: item.by || "",
        depositMode: item.depositMode || "desk",
        status: item.status || "available",
        claimedBy: item.claimedBy || "",
        claimedAt: item.status === "recovery_pending" ? now - 3600 * 1000 : null,
        createdAt: now - (item.hoursAgo || 0) * 3600 * 1000,
        image: item.image || null
      };
    });
  }

  function mapRowToItem(row) {
    return {
      id: row.id,
      title: row.title,
      category: row.category,
      placeId: row.place_id,
      description: row.description,
      spot: row.spot || "",
      by: row.finder_name || "",
      depositMode: row.deposit_mode || "desk",
      status: row.status || "available",
      claimedBy: row.claimed_by || "",
      claimedAt: row.claimed_at ? new Date(row.claimed_at).getTime() : null,
      createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
      image: row.image_data || null
    };
  }

  function mapItemToRow(item) {
    return {
      id: item.id,
      title: item.title,
      category: item.category,
      place_id: item.placeId,
      description: item.description,
      spot: item.spot || "",
      finder_name: item.by || "",
      deposit_mode: item.depositMode || "desk",
      status: item.status || "available",
      claimed_by: item.claimedBy || "",
      claimed_at: item.claimedAt ? new Date(item.claimedAt).toISOString() : null,
      image_data: item.image || null,
      created_at: new Date(item.createdAt).toISOString()
    };
  }

  function supabaseFetch(path, options) {
    var cfg = getConfig();
    var headers = Object.assign({
      apikey: cfg.key,
      Authorization: "Bearer " + cfg.key,
      "Content-Type": "application/json"
    }, (options && options.headers) || {});

    return fetch(cfg.url + "/rest/v1/" + path, Object.assign({}, options, { headers: headers }))
      .then(function (res) {
        if (!res.ok) {
          return res.text().then(function (txt) {
            throw new Error("Supabase HTTP " + res.status + ": " + txt);
          });
        }
        if (res.status === 204) return null;
        return res.json();
      });
  }

  function loadLocalItems() {
    if (memoryItems) return memoryItems;
    var stored = safeRead(ITEMS_KEY, null);
    if (Array.isArray(stored) && stored.length > 0) {
      memoryItems = stored;
    } else {
      memoryItems = cloneInitialItems();
      safeWrite(ITEMS_KEY, memoryItems);
    }
    return memoryItems;
  }

  function loadLocalMessages() {
    var stored = safeRead(MESSAGES_KEY, null);
    memoryMessages = stored && typeof stored === "object" ? stored : {};
    return memoryMessages;
  }

  global.KavetStore = {
    isCloudEnabled: function () {
      return activeMode === "cloud";
    },

    getAiEndpoint: function () {
      return getConfig().aiEndpoint;
    },

    init: function () {
      var cfg = getConfig();
      if (!cfg.enabled) {
        activeMode = "local";
        loadLocalItems();
        loadLocalMessages();
        return Promise.resolve({ mode: "local" });
      }

      return supabaseFetch("kavet_items?select=*&order=created_at.desc")
        .then(function (rows) {
          activeMode = "cloud";
          if (!rows || rows.length === 0) {
            var seedItems = cloneInitialItems();
            memoryItems = seedItems;
            return supabaseFetch("kavet_items", {
              method: "POST",
              headers: { Prefer: "return=representation" },
              body: JSON.stringify(seedItems.map(mapItemToRow))
            }).then(function () {
              return { mode: "cloud", seeded: true };
            });
          }
          memoryItems = rows.map(mapRowToItem);
          return { mode: "cloud" };
        })
        .catch(function (err) {
          console.warn("Supabase indisponible, bascule en mode démo local :", err);
          activeMode = "local";
          loadLocalItems();
          loadLocalMessages();
          return { mode: "local", fallback: true };
        });
    },

    getItems: function () {
      var list = memoryItems || loadLocalItems();
      return list.slice().sort(function (a, b) {
        return b.createdAt - a.createdAt;
      });
    },

    addItem: function (payload) {
      var newItem = {
        id: "item-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        title: payload.title,
        category: payload.category,
        placeId: payload.placeId,
        description: payload.description,
        spot: payload.spot || "",
        by: payload.by || "",
        depositMode: payload.depositMode || "desk",
        status: "available",
        claimedBy: "",
        claimedAt: null,
        createdAt: Date.now(),
        image: payload.image || null
      };

      memoryItems = [newItem].concat(memoryItems || loadLocalItems());

      if (activeMode === "cloud") {
        return supabaseFetch("kavet_items", {
          method: "POST",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify(mapItemToRow(newItem))
        }).then(function () {
          return newItem;
        });
      }

      safeWrite(ITEMS_KEY, memoryItems);
      return Promise.resolve(newItem);
    },

    updateItem: function (itemId, patch) {
      memoryItems = (memoryItems || loadLocalItems()).map(function (item) {
        return item.id === itemId ? Object.assign({}, item, patch) : item;
      });

      if (activeMode === "cloud") {
        var rowPatch = {};
        if (patch.status !== undefined) rowPatch.status = patch.status;
        if (patch.claimedBy !== undefined) rowPatch.claimed_by = patch.claimedBy;
        if (patch.claimedAt !== undefined) {
          rowPatch.claimed_at = patch.claimedAt ? new Date(patch.claimedAt).toISOString() : null;
        }
        return supabaseFetch("kavet_items?id=eq." + encodeURIComponent(itemId), {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify(rowPatch)
        });
      }

      safeWrite(ITEMS_KEY, memoryItems);
      return Promise.resolve();
    },

    removeItem: function (itemId) {
      memoryItems = (memoryItems || loadLocalItems()).filter(function (item) {
        return item.id !== itemId;
      });
      delete memoryMessages[itemId];

      if (activeMode === "cloud") {
        return supabaseFetch("kavet_items?id=eq." + encodeURIComponent(itemId), {
          method: "DELETE",
          headers: { Prefer: "return=minimal" }
        });
      }

      safeWrite(ITEMS_KEY, memoryItems);
      safeWrite(MESSAGES_KEY, memoryMessages);
      return Promise.resolve();
    },

    getMessages: function (itemId) {
      return (memoryMessages[itemId] || []).slice();
    },

    fetchMessages: function (itemId) {
      if (activeMode !== "cloud") {
        loadLocalMessages();
        return Promise.resolve(this.getMessages(itemId));
      }
      return supabaseFetch(
        "kavet_messages?item_id=eq." + encodeURIComponent(itemId) + "&order=created_at.asc"
      ).then(function (rows) {
        var list = (rows || []).map(function (r) {
          return {
            id: r.id,
            target: r.target,
            text: r.body,
            createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now()
          };
        });
        memoryMessages[itemId] = list;
        return list.slice();
      });
    },

    addMessage: function (itemId, target, text) {
      var entry = {
        id: "msg-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        target: target,
        text: text,
        createdAt: Date.now()
      };
      var list = (memoryMessages[itemId] || []).slice();
      list.push(entry);
      memoryMessages[itemId] = list;

      if (activeMode === "cloud") {
        return supabaseFetch("kavet_messages", {
          method: "POST",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            id: entry.id,
            item_id: itemId,
            target: target,
            body: text,
            created_at: new Date(entry.createdAt).toISOString()
          })
        }).then(function () {
          return entry;
        });
      }

      safeWrite(MESSAGES_KEY, memoryMessages);
      return Promise.resolve(entry);
    },

    resetDemo: function () {
      var seeded = cloneInitialItems();
      memoryItems = seeded;
      memoryMessages = {};

      if (activeMode === "cloud") {
        return supabaseFetch("kavet_items?id=neq.__none__", { method: "DELETE" })
          .then(function () {
            return supabaseFetch("kavet_items", {
              method: "POST",
              headers: { Prefer: "return=minimal" },
              body: JSON.stringify(seeded.map(mapItemToRow))
            });
          })
          .then(function () {
            return seeded;
          });
      }

      safeWrite(ITEMS_KEY, memoryItems);
      safeWrite(MESSAGES_KEY, memoryMessages);
      return Promise.resolve(memoryItems);
    },

    getTheme: function () {
      try {
        return global.localStorage.getItem(THEME_KEY) || "";
      } catch (e) {
        return "";
      }
    },

    setTheme: function (theme) {
      try {
        if (theme) {
          global.localStorage.setItem(THEME_KEY, theme);
        } else {
          global.localStorage.removeItem(THEME_KEY);
        }
      } catch (e) {
        // Ignore storage errors
      }
    }
  };
})(window);
