import { describe, it, expect } from 'vitest';
import {
  BUSINESS_TIMEZONE,
  getDamascusTodayYmd,
  formatDamascusDate,
  isDamascusToday,
  isDamascusPast,
} from './timezone';

describe('Admin Timezone Utilities (Asia/Damascus)', () => {
  it('defines authoritative business timezone as Asia/Damascus', () => {
    expect(BUSINESS_TIMEZONE).toBe('Asia/Damascus');
  });

  describe('getDamascusTodayYmd', () => {
    it('returns YYYY-MM-DD corresponding to Damascus local date', () => {
      // 2026-11-25 21:05:00 UTC = 2026-11-26 00:05:00 in Damascus (UTC+3)
      const instant = new Date('2026-11-25T21:05:00.000Z');
      expect(getDamascusTodayYmd(instant)).toBe('2026-11-26');
    });

    it('returns current date in Damascus when no argument provided', () => {
      const ymd = getDamascusTodayYmd();
      expect(ymd).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  describe('formatDamascusDate', () => {
    it('formats UTC midnight date to Damascus date correctly', () => {
      // 2026-12-05T00:00:00.000Z in Damascus is 2026-12-05 at 03:00:00
      const formatted = formatDamascusDate('2026-12-05T00:00:00.000Z', 'en');
      expect(formatted).toContain('Dec 5, 2026');
    });

    it('formats existing T10:00:00.000Z appointment date to correct Damascus date', () => {
      // 2026-12-05T10:00:00.000Z in Damascus is 2026-12-05 at 13:00:00 (1 PM)
      const formatted = formatDamascusDate('2026-12-05T10:00:00.000Z', 'en');
      expect(formatted).toContain('Dec 5, 2026');
    });

    it('formats Damascus midnight instant (UTC 21:00 on previous day) to Damascus calendar date', () => {
      // 2026-12-04T21:00:00.000Z in Damascus is Dec 5, 2026 at 00:00:00 AM
      const formatted = formatDamascusDate('2026-12-04T21:00:00.000Z', 'en');
      expect(formatted).toContain('Dec 5, 2026');
    });

    it('formats in Arabic locale correctly in Asia/Damascus', () => {
      const formatted = formatDamascusDate('2026-12-05T10:00:00.000Z', 'ar');
      expect(formatted).toBeDefined();
      expect(typeof formatted).toBe('string');
    });
  });

  describe('isDamascusToday & isDamascusPast', () => {
    // Reference now: 2026-11-26 12:00:00 in Damascus (UTC: 2026-11-26T09:00:00.000Z)
    const refNow = new Date('2026-11-26T09:00:00.000Z');

    it('identifies today appointment correctly in Damascus', () => {
      // Appointment on 2026-11-26T10:00:00.000Z is today in Damascus
      expect(isDamascusToday('2026-11-26T10:00:00.000Z', refNow)).toBe(true);
      expect(isDamascusPast('2026-11-26T10:00:00.000Z', refNow)).toBe(false);
    });

    it('identifies past appointment correctly in Damascus', () => {
      // Appointment on 2026-11-25T10:00:00.000Z is yesterday (past) in Damascus
      expect(isDamascusToday('2026-11-25T10:00:00.000Z', refNow)).toBe(false);
      expect(isDamascusPast('2026-11-25T10:00:00.000Z', refNow)).toBe(true);
    });

    it('identifies future appointment correctly in Damascus', () => {
      // Appointment on 2026-11-27T10:00:00.000Z is tomorrow (future) in Damascus
      expect(isDamascusToday('2026-11-27T10:00:00.000Z', refNow)).toBe(false);
      expect(isDamascusPast('2026-11-27T10:00:00.000Z', refNow)).toBe(false);
    });
  });
});
