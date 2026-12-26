// Shared persistence boundary for both learning pages. No server data is stored.
(() => {
  function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function createProgressStore(key, normalize, status) {
    let parsed = {};
    let message = "Progress saves in this browser when storage is available.";
    let memoryOnly = false;
    let raw;
    try {
      raw = localStorage.getItem(key);
    } catch (_) {
      memoryOnly = true;
      message = "Progress is kept on this page only. Reloading may lose it.";
    }
    if (raw != null) {
      try {
        parsed = JSON.parse(raw);
        if (!isRecord(parsed)) throw new Error("Unsupported progress shape");
      } catch (_) {
        parsed = {};
        message = "Saved progress could not be read. Starting with empty progress.";
      }
    }
    let value = normalize(parsed);
    status.textContent = message;
    return {
      read() {
        // Preserve other open pages' edits when storage is healthy. After a
        // failed write, keep this page's unsaved progress until a save succeeds.
        if (!memoryOnly) {
          let latest;
          try {
            latest = localStorage.getItem(key);
          } catch (_) {
            memoryOnly = true;
            status.textContent = "Progress is kept on this page only. Reloading may lose it.";
            return value;
          }
          try {
            const candidate = latest == null ? {} : JSON.parse(latest);
            if (isRecord(candidate)) value = normalize(candidate);
          } catch (_) {
            // A damaged external write must not erase this page's good state.
          }
        }
        return value;
      },
      save() {
        // The in-memory value remains authoritative for this page, even when
        // quota or browser privacy settings prevent a write.
        try {
          localStorage.setItem(key, JSON.stringify(value));
          memoryOnly = false;
          status.textContent = "Progress saved in this browser.";
        } catch (_) {
          memoryOnly = true;
          status.textContent = "Progress is kept on this page only. Reloading may lose it.";
        }
      }
    };
  }

  window.LearningTools = { isRecord, createProgressStore };
})();
