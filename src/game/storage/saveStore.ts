/**
 * IRONCRYPT — storage abstraction (M1 architecture contract, bigger).
 *
 * Web build uses localStorage; the future Steam (M5) build swaps in a
 * file-based provider (Steam Cloud) without touching call sites.
 */

export interface StorageProvider {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

class WebStorageProvider implements StorageProvider {
  getItem(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null; // private mode / quota / SSR
    }
  }

  setItem(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota errors
    }
  }

  removeItem(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
}

let activeProvider: StorageProvider =
  typeof window !== 'undefined' && window.localStorage
    ? new WebStorageProvider()
    : /* SSR / tests fallback */ createMemoryProvider();

function createMemoryProvider(): StorageProvider {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

export function setStorageProvider(provider: StorageProvider): void {
  activeProvider = provider;
}

export function getStorageProvider(): StorageProvider {
  return activeProvider;
}

export const storage: StorageProvider = {
  getItem: (k) => activeProvider.getItem(k),
  setItem: (k, v) => activeProvider.setItem(k, v),
  removeItem: (k) => activeProvider.removeItem(k),
};
