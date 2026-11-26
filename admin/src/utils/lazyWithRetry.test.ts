import { describe, it, expect, vi, beforeEach } from 'vitest';
import { lazyWithRetry } from './lazyWithRetry';

describe('lazyWithRetry Utility', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('creates a lazy exotic component', () => {
    const DummyComponent = () => null;
    const factory = vi.fn().mockResolvedValue({ default: DummyComponent });

    const LazyComp = lazyWithRetry(factory);
    expect(LazyComp).toBeDefined();
    expect(typeof LazyComp).toBe('object');
  });
});
