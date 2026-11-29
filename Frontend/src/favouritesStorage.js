
import { useSyncExternalStore } from "react";

const STORAGE_PREFIX =
  "boardinglk_student_favourites";

const DEMO_STORAGE_KEY =
  "boardinglk_demo_student_favourites";

const EVENT_NAME =
  "boardinglk-favourites-changed";

function getStorageKey() {
  const isTesting =
    import.meta.env.DEV &&
    window.location.pathname.startsWith("/test-");

  if (isTesting) {
    return DEMO_STORAGE_KEY;
  }

  try {
    const user = JSON.parse(
      localStorage.getItem("user")
    );

    if (
      user?.role === "student" &&
      user.id != null
    ) {
      return `${STORAGE_PREFIX}_${user.id}`;
    }

    return null;
  } catch {
    return null;
  }
}

function getSnapshot() {
  try {
    const key = getStorageKey();

    if (!key) return "[]";

    return localStorage.getItem(key) || "[]";
  } catch {
    return "[]";
  }
}

function subscribe(callback) {
  window.addEventListener(EVENT_NAME, callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener(
      EVENT_NAME,
      callback
    );

    window.removeEventListener(
      "storage",
      callback
    );
  };
}

function parseFavourites(value) {
  try {
    const ids = JSON.parse(value);

    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

export function getFavourites() {
  return parseFavourites(getSnapshot());
}

export function toggleFavourite(id) {
  if (id == null) return false;

  const key = getStorageKey();

  if (!key) return false;

  const current = getFavourites();

  const exists = current.some(
    (itemId) => String(itemId) === String(id)
  );

  const updated = exists
    ? current.filter(
        (itemId) => String(itemId) !== String(id)
      )
    : [...current, id];

  try {
    localStorage.setItem(
      key,
      JSON.stringify(updated)
    );

    window.dispatchEvent(
      new Event(EVENT_NAME)
    );

    return true;
  } catch {
    return false;
  }
}

export function useFavourites() {
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot
  );

  return parseFavourites(snapshot);
}
