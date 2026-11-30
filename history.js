const STORAGE_KEY = "pix-history";
const MAX_ENTRIES = 50;

// Entries are ordered from newest to oldest and identified by their Pix code.
export function loadHistory(storage) {
  try {
    const entries = JSON.parse(storage.getItem(STORAGE_KEY));
    return Array.isArray(entries) ? entries : [];
  } catch {
    return [];
  }
}

function saveHistory(storage, entries) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // The history is a convenience, so a blocked or full storage is not an error.
  }
  return entries;
}

export function addToHistory(storage, entry) {
  const others = loadHistory(storage).filter((other) => other.code !== entry.code);
  return saveHistory(storage, [entry, ...others].slice(0, MAX_ENTRIES));
}

export function removeFromHistory(storage, code) {
  return saveHistory(
    storage,
    loadHistory(storage).filter((entry) => entry.code !== code),
  );
}
