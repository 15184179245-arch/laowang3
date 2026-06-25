/**
 * 老王3.0 降级策略模块 — 内存缓存提供者
 */
export class MemoryCacheProvider {
    store = new Map();
    get(key) {
        const entry = this.store.get(key);
        if (entry === undefined) {
            return undefined;
        }
        if (Date.now() > entry.expiresAt) {
            this.store.delete(key);
            return undefined;
        }
        return entry.value;
    }
    set(key, value, ttlMs) {
        this.store.set(key, {
            value,
            expiresAt: Date.now() + ttlMs,
        });
    }
    has(key) {
        return this.get(key) !== undefined;
    }
    delete(key) {
        return this.store.delete(key);
    }
    cleanup() {
        const now = Date.now();
        let cleaned = 0;
        for (const [key, entry] of this.store.entries()) {
            if (now > entry.expiresAt) {
                this.store.delete(key);
                cleaned++;
            }
        }
        return cleaned;
    }
    get size() {
        return this.store.size;
    }
}
//# sourceMappingURL=fallback-cache.js.map