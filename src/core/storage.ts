export type StoragePort = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const memory = new Map<string, string | null>();

export const browserStorage: StoragePort = {
  getItem(key) {
    if (memory.has(key)) return memory.get(key) ?? null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    try {
      window.localStorage.setItem(key, value);
      memory.delete(key);
    } catch {
      memory.set(key, value);
    }
  },
  removeItem(key) {
    try {
      window.localStorage.removeItem(key);
      memory.delete(key);
    } catch {
      memory.set(key, null);
    }
  },
};

export function readJson(storage: StoragePort, key: string): unknown {
  const raw = storage.getItem(key);
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}
