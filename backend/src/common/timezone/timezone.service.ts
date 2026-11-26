import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface DayBounds {
  ymd: string;
  start: Date;
  end: Date;
}

@Injectable()
export class TimezoneService {
  private readonly logger = new Logger(TimezoneService.name);
  private readonly timezone: string;

  constructor(private readonly configService: ConfigService) {
    this.timezone =
      this.configService.get<string>('businessTimezone') ||
      process.env.BUSINESS_TIMEZONE ||
      'Asia/Damascus';

    // Validate IANA rules at initialization
    try {
      Intl.DateTimeFormat(undefined, { timeZone: this.timezone });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Invalid business timezone '${this.timezone}': ${msg}`);
      throw new Error(`Invalid business timezone: '${this.timezone}'`);
    }
  }

  /**
   * Returns the authoritative business timezone identifier (e.g. 'Asia/Damascus').
   */
  getBusinessTimezone(): string {
    return this.timezone;
  }

  /**
   * Returns the current calendar date in the business timezone formatted as YYYY-MM-DD.
   */
  getTodayYmd(now: Date = new Date()): string {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: this.timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(now);
  }

  /**
   * Returns the calendar date (YYYY-MM-DD) for a given Date or ISO string in the business timezone.
   */
  getYmd(dateOrStr: Date | string): string {
    if (typeof dateOrStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateOrStr.trim())) {
      return dateOrStr.trim();
    }
    const d = dateOrStr instanceof Date ? dateOrStr : new Date(dateOrStr);
    if (isNaN(d.getTime())) {
      throw new Error(`Invalid date provided to getYmd: ${dateOrStr}`);
    }
    return this.getTodayYmd(d);
  }

  /**
   * Calculates the exact UTC offset in milliseconds for the business timezone at a specific instant.
   */
  private getTzOffsetMs(instant: Date): number {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: this.timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
      fractionalSecondDigits: 3,
    });
    const parts = dtf.formatToParts(instant);
    const p: Record<string, string> = {};
    for (const part of parts) {
      p[part.type] = part.value;
    }
    const localMs = Date.UTC(
      Number(p.year),
      Number(p.month) - 1,
      Number(p.day),
      Number(p.hour),
      Number(p.minute),
      Number(p.second),
      Number(p.fractionalSecond || 0),
    );
    return localMs - instant.getTime();
  }

  /**
   * Calculates the exact start-of-day (00:00:00.000) and end-of-day (23:59:59.999)
   * in Asia/Damascus converted to UTC Date instants.
   *
   * @param dateOrYmd Calendar date string (YYYY-MM-DD) or Date object. Defaults to current instant.
   */
  getDayBounds(dateOrYmd: Date | string = new Date()): DayBounds {
    const ymd = this.getYmd(dateOrYmd);
    const [year, month, day] = ymd.split('-').map(Number);

    // Calculate start-of-day (Damascus 00:00:00.000)
    const localMidnightMs = Date.UTC(year, month - 1, day, 0, 0, 0, 0);
    const offsetStart = this.getTzOffsetMs(new Date(localMidnightMs));
    let start = new Date(localMidnightMs - offsetStart);
    const offsetStartCheck = this.getTzOffsetMs(start);
    if (offsetStartCheck !== offsetStart) {
      start = new Date(localMidnightMs - offsetStartCheck);
    }

    // Calculate end-of-day (Damascus 23:59:59.999)
    const localEndMs = Date.UTC(year, month - 1, day, 23, 59, 59, 999);
    const offsetEnd = this.getTzOffsetMs(new Date(localEndMs));
    let end = new Date(localEndMs - offsetEnd);
    const offsetEndCheck = this.getTzOffsetMs(end);
    if (offsetEndCheck !== offsetEnd) {
      end = new Date(localEndMs - offsetEndCheck);
    }

    return { ymd, start, end };
  }

  /**
   * Formats a date explicitly in the business timezone.
   */
  formatDate(
    date: Date | string,
    options: Intl.DateTimeFormatOptions = {},
    locale = 'en-US',
  ): string {
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) {
      return String(date);
    }
    return new Intl.DateTimeFormat(locale, {
      ...options,
      timeZone: this.timezone,
    }).format(d);
  }

  /**
   * Normalizes an incoming appointment date string or Date into a stored UTC Date.
   *
   * Normalizes to Damascus midday (local 12:00:00 PM = start + 12 hours = 09:00:00.000Z)
   * so that it remains strictly in the middle of the Damascus calendar day and displays
   * identically across UTC, local, and regional offsets.
   */
  normalizeAppointmentDate(input: string | Date): Date {
    let ymd: string;
    if (typeof input === 'string') {
      const trimmed = input.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        ymd = trimmed;
      } else {
        const d = new Date(trimmed);
        if (isNaN(d.getTime())) {
          throw new Error(`Invalid appointment date: ${input}`);
        }
        ymd = this.getYmd(d);
      }
    } else if (input instanceof Date) {
      if (isNaN(input.getTime())) {
        throw new Error(`Invalid appointment date: ${input}`);
      }
      ymd = this.getYmd(input);
    } else {
      throw new Error(`Invalid appointment date: ${input}`);
    }

    const { start } = this.getDayBounds(ymd);
    // Damascus noon: start + 12 hours (09:00:00.000Z in UTC)
    return new Date(start.getTime() + 12 * 3600 * 1000);
  }

  /**
   * Determines whether an appointment calendar day has completely concluded in Damascus.
   * A calendar day is considered concluded only after its 23:59:59.999 Damascus boundary.
   */
  isCalendarDatePassed(dateOrYmd: Date | string, referenceNow: Date = new Date()): boolean {
    const { end } = this.getDayBounds(dateOrYmd);
    // Allow 60 seconds tolerance for network clock skew
    return end.getTime() < referenceNow.getTime() - 60000;
  }
}
