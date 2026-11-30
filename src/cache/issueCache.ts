import type { LinearIssue, CacheEntry } from '../types';

export class IssueCache {
  private cache: Map<string, CacheEntry<LinearIssue>> = new Map();
  private errorCache: Map<string, CacheEntry<null>> = new Map();

  get(identifier: string, ttlSeconds: number): LinearIssue | null {
    const entry = this.cache.get(identifier);
    if (!entry) {
      return null;
    }

    const now = Date.now();
    const age = (now - entry.timestamp) / 1000;

    if (age > ttlSeconds) {
      this.cache.delete(identifier);
      return null;
    }

    return entry.data;
  }

  set(identifier: string, issue: LinearIssue): void {
    this.cache.set(identifier, {
      data: issue,
      timestamp: Date.now(),
    });
    this.errorCache.delete(identifier);
  }

  getError(identifier: string, ttlSeconds: number): string | null {
    const entry = this.errorCache.get(identifier);
    if (!entry) {
      return null;
    }

    const now = Date.now();
    const age = (now - entry.timestamp) / 1000;

    if (age > ttlSeconds) {
      this.errorCache.delete(identifier);
      return null;
    }

    return entry.error ?? null;
  }

  setError(identifier: string, error: string): void {
    this.errorCache.set(identifier, {
      data: null,
      timestamp: Date.now(),
      error,
    });
  }

  has(identifier: string): boolean {
    return this.cache.has(identifier) || this.errorCache.has(identifier);
  }

  clear(): void {
    this.cache.clear();
    this.errorCache.clear();
  }

  size(): number {
    return this.cache.size;
  }
}
