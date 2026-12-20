/* Local and session storage that never throws: private windows and strict settings may refuse
   both, and the pages then just forget. */

function safe(area: () => Storage) {
  return {
    get(key: string): string | null {
      try {
        return area().getItem(key);
      } catch {
        return null;
      }
    },
    set(key: string, value: string): void {
      try {
        area().setItem(key, value);
      } catch {
        // not remembered
      }
    },
    remove(key: string): void {
      try {
        area().removeItem(key);
      } catch {
        // nothing to remove
      }
    },
    /** A value stored as JSON, or null when it is missing or broken. */
    getJson<T>(key: string): T | null {
      try {
        return JSON.parse(area().getItem(key) ?? "null") as T | null;
      } catch {
        return null;
      }
    },
    setJson(key: string, value: unknown): void {
      this.set(key, JSON.stringify(value));
    },
  };
}

export const local = safe(() => localStorage);
export const session = safe(() => sessionStorage);
