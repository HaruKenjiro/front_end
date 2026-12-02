import type { UserAccount } from "@/types/user";

const TOKEN_KEY = "inventaris_token";
const USER_KEY = "inventaris_current_user";

const isBrowser = () => typeof window !== "undefined";

/**
 * Sesi disimpan di localStorage jika "Ingat sesi" dicentang,
 * selain itu di sessionStorage (hilang saat tab/browser ditutup).
 */
const readFromStorages = (key: string): string | null => {
  if (!isBrowser()) return null;
  try {
    return sessionStorage.getItem(key) ?? localStorage.getItem(key);
  } catch {
    return null;
  }
};

const activeStorage = (): Storage | null => {
  if (!isBrowser()) return null;
  return localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
};

export const getToken = (): string | null => readFromStorages(TOKEN_KEY);

export const getStoredUser = (): UserAccount | null => {
  const raw = readFromStorages(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserAccount;
  } catch {
    return null;
  }
};

export const saveSession = (token: string, user: UserAccount, remember: boolean) => {
  clearSession();
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(TOKEN_KEY, token);
  storage.setItem(USER_KEY, JSON.stringify(user));
};

/** Perbarui data user tanpa mengganti token (mis. setelah role diubah). */
export const updateStoredUser = (user: UserAccount) => {
  activeStorage()?.setItem(USER_KEY, JSON.stringify(user));
};

export const clearSession = () => {
  if (!isBrowser()) return;
  for (const storage of [sessionStorage, localStorage]) {
    storage.removeItem(TOKEN_KEY);
    storage.removeItem(USER_KEY);
  }
};
