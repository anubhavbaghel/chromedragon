(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});
  const STORAGE_PREFIX = 'dragonCompanion:';

  /**
   * SharedStorage abstracts chrome.storage.local with a localStorage fallback
   * for standalone preview/testing environments.
   */
  class SharedStorage {
    constructor() {
      this._hasChromeStorage =
        typeof chrome !== 'undefined' &&
        chrome.storage &&
        chrome.storage.local;
    }

    async get(key, defaultValue = null) {
      if (this._hasChromeStorage) {
        return new Promise((resolve) => {
          chrome.storage.local.get([key], (result) => {
            if (chrome.runtime && chrome.runtime.lastError) {
              resolve(defaultValue);
              return;
            }
            resolve(key in result ? result[key] : defaultValue);
          });
        });
      }

      try {
        const raw = root.localStorage.getItem(STORAGE_PREFIX + key);
        return raw !== null ? JSON.parse(raw) : defaultValue;
      } catch (_) {
        return defaultValue;
      }
    }

    async set(key, value) {
      if (this._hasChromeStorage) {
        return new Promise((resolve) => {
          chrome.storage.local.set({ [key]: value }, () => resolve());
        });
      }

      try {
        root.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
      } catch (_) {
        // Ignore storage quota or private mode errors in preview
      }
    }
  }

  ns.SharedStorage = SharedStorage;
})(typeof globalThis !== 'undefined' ? globalThis : window);
