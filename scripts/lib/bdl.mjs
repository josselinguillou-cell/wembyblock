// Client BALLDONTLIE : pagination, débit et nouvelles tentatives.
const BASE = "https://api.balldontlie.io";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export class TierError extends Error {}

/**
 * @param {string} apiKey
 * @param {{perMinute?: number, fetchImpl?: typeof fetch, sleep?: (ms:number)=>Promise<void>}} [options]
 */
export function createClient(apiKey, { perMinute = 50, fetchImpl = fetch, sleep = wait } = {}) {
  const gap = 60_000 / perMinute;
  let nextSlot = 0;

  async function get(path, params) {
    const url = `${BASE}${path}?${params}`;
    for (let attempt = 1; ; attempt++) {
      const pause = nextSlot - Date.now();
      if (pause > 0) await sleep(pause);
      nextSlot = Date.now() + gap;
      let res;
      try {
        res = await fetchImpl(url, { headers: { Authorization: apiKey }, signal: AbortSignal.timeout(30_000) });
      } catch (e) {
        if (attempt >= 5) throw new Error(`${path} : ${e.message}`);
        await sleep(2_000 * attempt);
        continue;
      }
      if (res.ok) return res.json();
      if (res.status === 401 || res.status === 403)
        throw new TierError(`${path} : accès refusé (${res.status}). Clé absente, invalide ou offre insuffisante.`);
      if ((res.status === 429 || res.status >= 500) && attempt < 5) {
        await sleep(res.status === 429 ? 20_000 * attempt : 3_000 * attempt);
        continue;
      }
      throw new Error(`${path} : HTTP ${res.status}`);
    }
  }

  /** Lit toutes les pages. Les tableaux deviennent des paramètres répétés. */
  async function all(path, query = {}) {
    const rows = [];
    let cursor;
    do {
      const params = new URLSearchParams();
      for (const [k, v] of Object.entries(query)) for (const x of [v].flat()) params.append(k, x);
      if (!("per_page" in query)) params.append("per_page", "100");
      if (cursor != null) params.append("cursor", cursor);
      const page = await get(path, params);
      rows.push(...(page.data ?? []));
      const next = page.meta?.next_cursor;
      if (next != null && next === cursor) throw new Error(`${path} : pagination bloquée`);
      cursor = next;
    } while (cursor != null);
    return rows;
  }

  return { all };
}
