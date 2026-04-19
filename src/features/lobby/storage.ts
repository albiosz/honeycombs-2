const PLAYER_NAME_STORAGE_KEY = "honeycombs-player-name";

export function getStoredPlayerName() {
  if (typeof window === "undefined") {
    return "";
  }

  return window.localStorage.getItem(PLAYER_NAME_STORAGE_KEY) ?? "";
}

export function setStoredPlayerName(displayName: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(PLAYER_NAME_STORAGE_KEY, displayName.trim());
}
