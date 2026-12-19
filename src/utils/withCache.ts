import { logger } from "./logger";

export function withCache<T>(
  read: () => Promise<T | Error>,
  cache: SimpleDataStore<T>,
): () => Promise<T | Error> {
  return async () => {
    const cachedData = await cache.read();
    if (!(cachedData instanceof Error)) return cachedData;

    const data = await read();
    if (data instanceof Error) {
      return new Error("All caches failed to provide data.");
    }

    const writeError = await cache.write?.(data);
    if (writeError instanceof Error) {
      logger.error(`Failed to write to cache: ${writeError.message}`);
    }

    return data;
  };
}

export interface SimpleDataStore<T> {
  /** Reads data from the cache. Returns data or an error if read fails/misses. */
  read: () => Promise<T | Error>;
  /** Optional. Writes data to the cache. Returns null on success or an error on failure. */
  write?: (data: T) => Promise<null | Error>;
}
