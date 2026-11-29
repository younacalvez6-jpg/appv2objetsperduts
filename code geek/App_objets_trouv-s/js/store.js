(function (global) {
  "use strict";

  var ITEMS_KEY = "retrouve_items_v1";
  var MESSAGES_KEY = "retrouve_messages_v1";
  var THEME_KEY = "retrouve_theme_v1";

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
    return global.RETROUVE_DATA.INITIAL_ITEMS.map(function (item) {
      return {
        id: item.id,
        title: item.title,
        category: item.category,
        placeId: item.placeId,
        description: item.description,
        spot: item.spot || "",
        by: item.by || "",
        depositMode: item.depositMode || "desk",
        status: item.status || "pending",
        storageNote: item.storageNote || "",
        createdAt: now - (item.hoursAgo || 0) * 3600 * 1000,
        image: item.image || null
      };
    });
  }

  var memoryItems = null;
  var memoryMessages = null;

  function loadItems() {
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

  function saveItems(items) {
    memoryItems = items;
    safeWrite(ITEMS_KEY, items);
  }

  function loadMessages() {
    if (memoryMessages) return memoryMessages;
    var stored = safeRead(MESSAGES_KEY, null);
    memoryMessages = stored && typeof stored === "object" ? stored : {};
    return memoryMessages;
  }

  function saveMessages(messages) {
    memoryMessages = messages;
    safeWrite(MESSAGES_KEY, messages);
  }

  global.RetrouveStore = {
    getItems: function () {
      return loadItems().slice().sort(function (a, b) {
        return b.createdAt - a.createdAt;
      });
    },

    addItem: function (payload) {
      var items = loadItems().slice();
      var newItem = {
        id: "item-" + Date.now(),
        title: payload.title,
        category: payload.category,
        placeId: payload.placeId,
        description: payload.description,
        spot: payload.spot || "",
        by: payload.by || "",
        depositMode: payload.depositMode || "desk",
        status: "pending",
        storageNote: "",
        createdAt: Date.now(),
        image: payload.image || null
      };
      items.unshift(newItem);
      saveItems(items);
      return newItem;
    },

    updateItem: function (itemId, patch) {
      var items = loadItems().map(function (item) {
        if (item.id !== itemId) return item;
        var updated = Object.assign({}, item, patch);
        return updated;
      });
      saveItems(items);
    },

    getMessages: function (itemId) {
      var all = loadMessages();
      return (all[itemId] || []).slice();
    },

    addMessage: function (itemId, target, text) {
      var all = Object.assign({}, loadMessages());
      var list = (all[itemId] || []).slice();
      var entry = {
        id: "msg-" + Date.now(),
        target: target,
        text: text,
        createdAt: Date.now()
      };
      list.push(entry);
      all[itemId] = list;
      saveMessages(all);
      return entry;
    },

    resetDemo: function () {
      memoryItems = cloneInitialItems();
      memoryMessages = {};
      safeWrite(ITEMS_KEY, memoryItems);
      safeWrite(MESSAGES_KEY, memoryMessages);
      return memoryItems;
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
