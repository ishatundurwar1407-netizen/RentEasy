/**
 * Lightweight zero-dependency in-memory TTL + bounded LRU cache for read-heavy
 * public API queries (e.g., listings search, featured listings, category counts).
 */
class QueryCache {
  constructor(maxEntries = 200) {
    this.maxEntries = maxEntries;
    this.store = new Map();
  }

  /**
   * Builds a deterministic cache key from a prefix and plain params object.
   * @param {string} prefix
   * @param {Object} params
   * @returns {string}
   */
  static buildKey(prefix, params = {}) {
    const sorted = Object.keys(params)
      .sort()
      .reduce((acc, key) => {
        if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
          acc[key] = params[key];
        }
        return acc;
      }, {});
    return `${prefix}:${JSON.stringify(sorted)}`;
  }

  /**
   * Retrieves a cached value if present and not expired.
   * @param {string} key
   * @returns {*} Cached value or undefined on miss
   */
  get(key) {
    if (process.env.DISABLE_QUERY_CACHE === 'true') return undefined;
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    // Refresh recency for simple LRU eviction
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  /**
   * Stores a value with a time-to-live in milliseconds.
   * @param {string} key
   * @param {*} value
   * @param {number} ttlMs
   */
  set(key, value, ttlMs = 60000) {
    if (process.env.DISABLE_QUERY_CACHE === 'true') return;
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  /**
   * Removes all cached entries whose key starts with the given prefix.
   * @param {string} prefix
   */
  invalidatePrefix(prefix) {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  /**
   * Clears the entire cache.
   */
  clear() {
    this.store.clear();
  }

  /**
   * Returns current entry count.
   * @returns {number}
   */
  size() {
    return this.store.size;
  }
}

const queryCache = new QueryCache(250);

const invalidateListingCache = () => {
  queryCache.invalidatePrefix('listings:');
};

module.exports = {
  QueryCache,
  queryCache,
  invalidateListingCache,
};
