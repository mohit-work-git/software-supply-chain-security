import { SESSION_STORAGE_KEY } from "@/app/config/constants";

let memoryToken: string | null = null;

export const sessionStore = {
  getToken(): string | null {
    if (memoryToken) {
      return memoryToken;
    }

    memoryToken = sessionStorage.getItem(SESSION_STORAGE_KEY);
    return memoryToken;
  },

  setToken(token: string): void {
    memoryToken = token;
    sessionStorage.setItem(SESSION_STORAGE_KEY, token);
  },

  clear(): void {
    memoryToken = null;
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  },
};
