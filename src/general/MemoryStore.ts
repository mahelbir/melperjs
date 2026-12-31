type CacheEntry<CacheValue> = {value: CacheValue; expiresAtMs: number};
type CacheTtlMs = number | (() => number);

function validateTtlMs(ttlMs: number): void {
    if (!Number.isSafeInteger(ttlMs) || ttlMs < 0) throw new RangeError("ttlMs must be a non-negative safe integer");
}

export class MemoryStore<CacheKey = unknown, CacheValue = unknown> {
    readonly #entries = new Map<CacheKey, CacheEntry<CacheValue>>();
    readonly #max: number;
    readonly #readTtlMs: () => number;
    #nextExpiryMs = Infinity;

    constructor({max = 1000, ttlMs = 0}: {max?: number; ttlMs?: CacheTtlMs} = {}) {
        if (!Number.isSafeInteger(max) || max < 1) throw new RangeError("max must be a positive safe integer");
        if (typeof ttlMs !== "function") validateTtlMs(ttlMs);
        this.#max = max;
        this.#readTtlMs = typeof ttlMs === "function" ? ttlMs : () => ttlMs;
    }

    get size(): number {
        this.#prune();
        return this.#entries.size;
    }

    get(cacheKey: CacheKey): CacheValue | undefined {
        const entry = this.#live(cacheKey);
        if (entry) this.#touch(cacheKey, entry);
        return entry?.value;
    }

    peek(cacheKey: CacheKey): CacheValue | undefined {
        return this.#live(cacheKey)?.value;
    }

    has(cacheKey: CacheKey): boolean {
        return this.#live(cacheKey) !== undefined;
    }

    set(cacheKey: CacheKey, cacheValue: CacheValue, {ttlMs = this.#readTtlMs()}: {ttlMs?: number} = {}): this {
        validateTtlMs(ttlMs);
        const expiresAtMs = ttlMs === 0 ? Infinity : Date.now() + ttlMs;
        this.#nextExpiryMs = Math.min(this.#nextExpiryMs, expiresAtMs);
        this.#touch(cacheKey, {value: cacheValue, expiresAtMs});
        if (this.size > this.#max) {
            const oldest = this.#entries.keys().next();
            if (!oldest.done) this.#entries.delete(oldest.value);
        }
        return this;
    }

    delete(cacheKey: CacheKey): boolean {
        return this.has(cacheKey) && this.#entries.delete(cacheKey);
    }

    clear(): void {
        this.#entries.clear();
        this.#nextExpiryMs = Infinity;
    }

    #touch(cacheKey: CacheKey, entry: CacheEntry<CacheValue>): void {
        this.#entries.delete(cacheKey);
        this.#entries.set(cacheKey, entry);
    }

    #live(cacheKey: CacheKey): CacheEntry<CacheValue> | undefined {
        const entry = this.#entries.get(cacheKey);
        if (entry && entry.expiresAtMs <= Date.now()) {
            this.#entries.delete(cacheKey);
            return undefined;
        }
        return entry;
    }

    #prune(): void {
        const nowMs = Date.now();
        if (nowMs < this.#nextExpiryMs) return;
        this.#nextExpiryMs = Infinity;
        for (const [cacheKey, entry] of this.#entries) {
            if (entry.expiresAtMs <= nowMs) this.#entries.delete(cacheKey);
            else this.#nextExpiryMs = Math.min(this.#nextExpiryMs, entry.expiresAtMs);
        }
    }
}
