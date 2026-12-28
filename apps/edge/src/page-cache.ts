/**
 * Public-page HTML caching helpers.
 *
 * Cloudflare's Cache API is per-data-center: `cache.delete("/slug")` only
 * affects the colo that handled the request, so two visitors in different
 * regions can be served two different generations of the same page until the
 * TTL expires. The fix is not a wider purge (impossible from one colo) but a
 * cache key that includes a hash of everything that changes the HTML: a doc or
 * plan change produces a new key, so every colo re-renders on its next hit
 * while unchanged pages keep their cached copy.
 */

export interface PageCacheEnv {
  PUBLIC_ORIGIN: string;
}

/** FNV-1a hash of the render inputs (doc + plan + indexable flag). */
export function renderVersion(doc: string, plan: string, indexable: number): string {
  let h = 0x811c9dc5;
  const input = `studio-responsive-v3|${plan}|${indexable}|${doc}`;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/** Canonical cache-key URL for a rendered page at a given content version. */
export function cacheKeyUrl(slug: string, version: string, req: Request): string {
  const url = new URL(req.url);
  url.pathname = `/${slug}`;
  url.search = `?v=${version}`;
  return url.toString();
}

/**
 * Best-effort purge of a page's cached HTML in the current colo.
 *
 * Never treated as correctness: the versioned cache key is what guarantees
 * freshness. This only avoids waiting out the TTL locally after a write.
 */
export async function purgePageCache(
  env: PageCacheEnv,
  slug: string,
  doc?: string,
  plan?: string,
  indexable = 0
): Promise<number> {
  const cache = caches.default;
  const targets = [`${env.PUBLIC_ORIGIN}/${slug}`];
  if (doc !== undefined) targets.push(`${env.PUBLIC_ORIGIN}/${slug}?v=${renderVersion(doc, plan || "free", indexable)}`);
  let deleted = 0;
  for (const t of targets) {
    try {
      if (await cache.delete(new Request(t))) deleted++;
    } catch {
      /* best effort */
    }
  }
  return deleted;
}
