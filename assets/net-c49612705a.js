// Asking other sites for data, and keeping their answers in the browser.
/** Answers kept in the browser, each under the resort's id. When there is no room, those of other resorts go first. */
export const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(`weather:${key}`)); } catch { return null; } },
  set(key, value) {
    const words = JSON.stringify(value), put = () => localStorage.setItem(`weather:${key}`, words), mine = `weather:${key.split(":")[0]}:`;
    try { put(); } catch {
      try {
        for (const other of Object.keys(localStorage)) if (/^weather:[\w-]+:(forecast\d+|season|station|spread)$/.test(other) && !other.startsWith(mine)) localStorage.removeItem(other);
        put();
      } catch { /* full or blocked: go on without a cache */ }
    }
  },
};

/** `signal` stops it, where one is given. */
export async function getJson(url, signal) {
  // A plain timer, not an AbortSignal for all: some previewers pass fetch on with postMessage, which can't copy a signal.
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`${new URL(url).host} took too long`)), 20e3); });
  const res = await Promise.race([signal ? fetch(url, { signal }) : fetch(url), late]).finally(() => clearTimeout(timer));
  if (!res.ok) throw Object.assign(new Error(`${new URL(url).host} answered ${res.status}`), { status: res.status });
  return res.json();
}

/** Asks once more after a short wait, unless the file is not there. */
export const getTwice = (url) => getJson(url).catch(async (error) => {
  if (error.status === 404) throw error;
  await new Promise((done) => setTimeout(done, 1500));
  return getJson(url);
});
