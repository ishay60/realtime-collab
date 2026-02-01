import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  generateId,
  generateUserColor,
  debounce,
  throttle,
  formatDate,
  truncate,
  sleep,
  retry,
  safeJsonParse,
  deepClone,
  getInitials,
} from '../utils';

describe('Utility Functions', () => {
  describe('generateId', () => {
    it('generates a unique ID', () => {
      const id1 = generateId();
      const id2 = generateId();
      expect(id1).not.toBe(id2);
    });

    it('generates ID of specified length', () => {
      const id = generateId(8);
      expect(id.length).toBe(8);
    });

    it('defaults to 12 characters', () => {
      const id = generateId();
      expect(id.length).toBe(12);
    });
  });

  describe('generateUserColor', () => {
    it('returns a valid hex color', () => {
      const color = generateUserColor();
      expect(color).toMatch(/^#[0-9A-F]{6}$/i);
    });

    it('returns one of the predefined colors', () => {
      const colors = [
        '#FF6B6B',
        '#4ECDC4',
        '#45B7D1',
        '#96CEB4',
        '#FFEAA7',
        '#DDA0DD',
        '#98D8C8',
        '#F7DC6F',
        '#BB8FCE',
        '#85C1E9',
      ];
      const color = generateUserColor();
      expect(colors).toContain(color);
    });
  });

  describe('debounce', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('delays function execution', () => {
      const fn = vi.fn();
      const debouncedFn = debounce(fn, 100);

      debouncedFn();
      expect(fn).not.toHaveBeenCalled();

      vi.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('resets timer on subsequent calls', () => {
      const fn = vi.fn();
      const debouncedFn = debounce(fn, 100);

      debouncedFn();
      vi.advanceTimersByTime(50);
      debouncedFn();
      vi.advanceTimersByTime(50);
      expect(fn).not.toHaveBeenCalled();

      vi.advanceTimersByTime(50);
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  describe('throttle', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('limits function execution rate', () => {
      const fn = vi.fn();
      const throttledFn = throttle(fn, 100);

      throttledFn();
      throttledFn();
      throttledFn();

      expect(fn).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(100);
      throttledFn();
      expect(fn).toHaveBeenCalledTimes(2);
    });
  });

  describe('formatDate', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2024-01-15T12:00:00Z'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('formats recent dates as "Just now"', () => {
      const date = new Date('2024-01-15T11:59:30Z');
      expect(formatDate(date)).toBe('Just now');
    });

    it('formats dates within an hour as minutes ago', () => {
      const date = new Date('2024-01-15T11:30:00Z');
      expect(formatDate(date)).toBe('30 minutes ago');
    });

    it('formats dates within a day as hours ago', () => {
      const date = new Date('2024-01-15T08:00:00Z');
      expect(formatDate(date)).toBe('4 hours ago');
    });

    it('formats dates within a week as days ago', () => {
      const date = new Date('2024-01-12T12:00:00Z');
      expect(formatDate(date)).toBe('3 days ago');
    });
  });

  describe('truncate', () => {
    it('truncates long strings', () => {
      const result = truncate('Hello, World!', 8);
      expect(result).toBe('Hello...');
    });

    it('does not truncate short strings', () => {
      const result = truncate('Hello', 10);
      expect(result).toBe('Hello');
    });

    it('handles exact length strings', () => {
      const result = truncate('Hello', 5);
      expect(result).toBe('Hello');
    });
  });

  describe('sleep', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('resolves after specified time', async () => {
      const promise = sleep(100);
      vi.advanceTimersByTime(100);
      await expect(promise).resolves.toBeUndefined();
    });
  });

  describe('retry', () => {
    it('succeeds on first attempt', async () => {
      const fn = vi.fn().mockResolvedValue('success');
      const result = await retry(fn);
      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('retries on failure', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new Error('fail'))
        .mockResolvedValue('success');

      const result = await retry(fn, 3, 10);
      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('throws after max retries', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('fail'));
      await expect(retry(fn, 2, 10)).rejects.toThrow('fail');
      expect(fn).toHaveBeenCalledTimes(2);
    });
  });

  describe('safeJsonParse', () => {
    it('parses valid JSON', () => {
      const result = safeJsonParse('{"key": "value"}', {});
      expect(result).toEqual({ key: 'value' });
    });

    it('returns fallback for invalid JSON', () => {
      const fallback = { default: true };
      const result = safeJsonParse('invalid', fallback);
      expect(result).toEqual(fallback);
    });
  });

  describe('deepClone', () => {
    it('creates a deep copy', () => {
      const original = { a: { b: { c: 1 } } };
      const clone = deepClone(original);

      expect(clone).toEqual(original);
      expect(clone).not.toBe(original);
      expect(clone.a).not.toBe(original.a);
    });
  });

  describe('getInitials', () => {
    it('returns initials from name', () => {
      expect(getInitials('John Doe')).toBe('JD');
      expect(getInitials('Alice')).toBe('A');
      expect(getInitials('John Paul Smith')).toBe('JP');
    });

    it('handles single character names', () => {
      expect(getInitials('J')).toBe('J');
    });
  });
});
