import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { TimezoneService } from './timezone.service';

describe('TimezoneService', () => {
  let service: TimezoneService;
  let mockConfigService: { get: jest.Mock };

  beforeEach(async () => {
    mockConfigService = {
      get: jest.fn().mockImplementation((key: string) => {
        if (key === 'businessTimezone') return 'Asia/Damascus';
        return undefined;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [TimezoneService, { provide: ConfigService, useValue: mockConfigService }],
    }).compile();

    service = module.get<TimezoneService>(TimezoneService);
  });

  it('initializes with authoritative Asia/Damascus timezone', () => {
    expect(service.getBusinessTimezone()).toBe('Asia/Damascus');
  });

  it('rejects an invalid IANA timezone string at startup', () => {
    mockConfigService.get.mockReturnValue('Invalid/MadeUp_Timezone');
    expect(() => new TimezoneService(mockConfigService as unknown as ConfigService)).toThrow(
      /Invalid business timezone/,
    );
  });

  describe('Day Boundary Calculations (Asia/Damascus)', () => {
    it('calculates Damascus midnight with UTC instant falling on previous calendar day', () => {
      // For calendar date 2026-11-26 in Damascus (UTC+3):
      // 00:00:00.000 local time = 2026-11-25T21:00:00.000Z in UTC
      const bounds = service.getDayBounds('2026-11-26');
      expect(bounds.ymd).toBe('2026-11-26');
      expect(bounds.start.toISOString()).toBe('2026-11-25T21:00:00.000Z');

      // Verify start instant in Damascus is midnight on Nov 26
      const startInDamascus = service.formatDate(bounds.start, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      });
      expect(startInDamascus).toContain('11/26/2026');
      expect(startInDamascus).toContain('00:00:00');
    });

    it('calculates the final millisecond of a Damascus calendar day', () => {
      // For calendar date 2026-11-26 in Damascus (UTC+3):
      // 23:59:59.999 local time = 2026-11-26T20:59:59.999Z in UTC
      const bounds = service.getDayBounds('2026-11-26');
      expect(bounds.end.toISOString()).toBe('2026-11-26T20:59:59.999Z');

      // Verify end instant in Damascus is 23:59:59 on Nov 26
      const endInDamascus = service.formatDate(bounds.end, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      });
      expect(endInDamascus).toContain('11/26/2026');
      expect(endInDamascus).toContain('23:59:59');
    });

    it('correctly handles month-end and year-end boundaries', () => {
      // 2026-12-31 in Damascus
      const yearEnd = service.getDayBounds('2026-12-31');
      expect(yearEnd.start.toISOString()).toBe('2026-12-30T21:00:00.000Z');
      expect(yearEnd.end.toISOString()).toBe('2026-12-31T20:59:59.999Z');

      // 2027-01-01 in Damascus
      const newYear = service.getDayBounds('2027-01-01');
      expect(newYear.start.toISOString()).toBe('2026-12-31T21:00:00.000Z');
      expect(newYear.end.toISOString()).toBe('2027-01-01T20:59:59.999Z');

      // Continuity check: newYear.start must be exactly 1 millisecond after yearEnd.end
      expect(newYear.start.getTime() - yearEnd.end.getTime()).toBe(1);
    });
  });

  describe('Appointment Date Normalization & Historical Compatibility', () => {
    it('normalizes YYYY-MM-DD input to Damascus noon (09:00:00.000Z UTC)', () => {
      const normalized = service.normalizeAppointmentDate('2026-12-05');
      // Damascus noon (12:00:00 PM) = 09:00:00.000Z
      expect(normalized.toISOString()).toBe('2026-12-05T09:00:00.000Z');

      // Formatted in Damascus displays December 5, 2026
      expect(service.formatDate(normalized, { dateStyle: 'short' })).toBe('12/5/26');
    });

    it('normalizes ISO 8601 strings and legacy T10:00:00Z to Damascus noon (09:00:00.000Z UTC)', () => {
      const normalizedIso = service.normalizeAppointmentDate('2026-12-05T10:00:00.000Z');
      expect(normalizedIso.toISOString()).toBe('2026-12-05T09:00:00.000Z');

      const normalizedNoon = service.normalizeAppointmentDate('2026-12-05T09:00:00.000Z');
      expect(normalizedNoon.toISOString()).toBe('2026-12-05T09:00:00.000Z');
    });

    it('preserves existing appointment records formatted with T10:00:00.000Z', () => {
      const existingRecord = new Date('2026-12-05T10:00:00.000Z');
      // Falls squarely within Damascus bounds for 2026-12-05
      const bounds = service.getDayBounds('2026-12-05');
      expect(existingRecord.getTime()).toBeGreaterThanOrEqual(bounds.start.getTime());
      expect(existingRecord.getTime()).toBeLessThanOrEqual(bounds.end.getTime());

      // Formatted in Damascus remains December 5, 2026
      expect(service.formatDate(existingRecord, { dateStyle: 'short' })).toBe('12/5/26');
    });

    it('preserves existing appointment records formatted with T00:00:00.000Z', () => {
      const existingUtcMidnight = new Date('2026-12-05T00:00:00.000Z');
      // In Damascus (UTC+3), this is 03:00:00 AM on 2026-12-05
      const bounds = service.getDayBounds('2026-12-05');
      expect(existingUtcMidnight.getTime()).toBeGreaterThanOrEqual(bounds.start.getTime());
      expect(existingUtcMidnight.getTime()).toBeLessThanOrEqual(bounds.end.getTime());

      expect(service.formatDate(existingUtcMidnight, { dateStyle: 'short' })).toBe('12/5/26');
    });

    it('preserves Damascus local midnight (previous UTC day: 2026-12-04T21:00:00.000Z)', () => {
      const damascusMidnight = new Date('2026-12-04T21:00:00.000Z');
      const bounds = service.getDayBounds('2026-12-05');
      expect(damascusMidnight.getTime()).toBe(bounds.start.getTime());

      expect(service.formatDate(damascusMidnight, { dateStyle: 'short' })).toBe('12/5/26');
    });
  });

  describe('isCalendarDatePassed', () => {
    it('returns false for current date or future dates in Damascus', () => {
      const ref = new Date('2026-11-25T12:00:00.000Z');
      expect(service.isCalendarDatePassed('2026-11-25', ref)).toBe(false);
      expect(service.isCalendarDatePassed('2026-11-26', ref)).toBe(false);
    });

    it('returns true for past calendar dates whose Damascus day has concluded', () => {
      // Current instant is 2026-11-26T12:00:00.000Z
      const ref = new Date('2026-11-26T12:00:00.000Z');
      // 2026-11-24 ended at 2026-11-24T20:59:59.999Z
      expect(service.isCalendarDatePassed('2026-11-24', ref)).toBe(true);
    });
  });
});
