import { safeRedisDel, safeRedisGet, safeRedisSet } from "@/lib/redis";

/**
 * Read-through Redis cache helper with graceful fallback when Redis is offline.
 */
export async function withRedisCache<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const cached = await safeRedisGet(key);
  if (cached) {
    try {
      return JSON.parse(cached) as T;
    } catch {
      // Ignore malformed cache entry and re-fetch
    }
  }

  const fresh = await fetcher();
  await safeRedisSet(key, JSON.stringify(fresh), ttlSeconds);
  return fresh;
}

export async function invalidateCatalogCache(): Promise<void> {
  await Promise.all([
    safeRedisDel("catalog:home:v1"),
    safeRedisDel("catalog:categories:v1"),
    safeRedisDel("catalog:api:categories:v1"),
  ]);
}
