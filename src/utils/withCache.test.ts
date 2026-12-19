import { withCache } from "./withCache";
import type { SimpleDataStore } from "./withCache";
import { logger } from "./logger";

describe("withCache", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns cached data without reading or writing", async () => {
    const read = jest.fn(async () => "fresh data");
    const cache: SimpleDataStore<string> = {
      read: jest.fn(async () => "cached data"),
      write: jest.fn(async () => null),
    };

    const result = await withCache(read, cache)();

    expect(result).toBe("cached data");
    expect(read).not.toHaveBeenCalled();
    expect(cache.write).not.toHaveBeenCalled();
  });

  it("reads and caches data after a cache miss", async () => {
    const data = "fresh data";
    const read = jest.fn(async () => data);
    const cache: SimpleDataStore<string> = {
      read: jest.fn(async () => new Error("Cache miss")),
      write: jest.fn(async () => null),
    };

    const result = await withCache(read, cache)();

    expect(result).toBe(data);
    expect(read).toHaveBeenCalledTimes(1);
    expect(cache.write).toHaveBeenCalledWith(data);
  });

  it("returns an error when the cache and source both fail", async () => {
    const read = jest.fn(async () => new Error("Source unavailable"));
    const cache: SimpleDataStore<string> = {
      read: jest.fn(async () => new Error("Cache miss")),
      write: jest.fn(async () => null),
    };

    const result = await withCache(read, cache)();

    expect(result).toEqual(new Error("All caches failed to provide data."));
    expect(cache.write).not.toHaveBeenCalled();
  });

  it("logs cache write failures and still returns the data", async () => {
    jest.spyOn(logger, "error").mockReturnThis();
    const writeError = new Error("Write failed");
    const read = jest.fn(async () => "fresh data");
    const cache: SimpleDataStore<string> = {
      read: jest.fn(async () => new Error("Cache miss")),
      write: jest.fn(async () => writeError),
    };

    const result = await withCache(read, cache)();
    expect(result).toBe("fresh data");
    expect(logger.error).toHaveBeenCalled();
  });

  it("supports stores without a write function", async () => {
    const read = jest.fn(async () => "fresh data");
    const cache: SimpleDataStore<string> = {
      read: jest.fn(async () => new Error("Cache miss")),
    };

    const result = await withCache(read, cache)();

    expect(result).toBe("fresh data");
  });
});