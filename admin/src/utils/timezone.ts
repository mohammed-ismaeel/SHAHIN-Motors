/**
 * Centralized business timezone definition and utilities for SHAHIN Motors.
 * Authoritative business timezone: Asia/Damascus
 */
export const BUSINESS_TIMEZONE = 'Asia/Damascus';

/**
 * Returns current calendar date in Asia/Damascus formatted as YYYY-MM-DD.
 */
export function getDamascusTodayYmd(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/**
 * Formats an appointment date string strictly in Asia/Damascus.
 */
export function formatDamascusDate(
  dateString: string | Date,
  locale: string = 'en',
  options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  },
): string {
  try {
    const d = dateString instanceof Date ? dateString : new Date(dateString);
    if (isNaN(d.getTime())) return String(dateString);
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA' : 'en-US', {
      ...options,
      timeZone: BUSINESS_TIMEZONE,
    }).format(d);
  } catch {
    return String(dateString);
  }
}

/**
 * Checks if an appointment date falls on today's calendar date in Asia/Damascus.
 */
export function isDamascusToday(dateStr: string | Date, now: Date = new Date()): boolean {
  try {
    const aptYmd = new Intl.DateTimeFormat('en-CA', {
      timeZone: BUSINESS_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(dateStr));
    return aptYmd === getDamascusTodayYmd(now);
  } catch {
    return false;
  }
}

/**
 * Checks if an appointment date falls on a calendar date prior to today in Asia/Damascus.
 */
export function isDamascusPast(dateStr: string | Date, now: Date = new Date()): boolean {
  try {
    const aptYmd = new Intl.DateTimeFormat('en-CA', {
      timeZone: BUSINESS_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(dateStr));
    return aptYmd < getDamascusTodayYmd(now);
  } catch {
    return false;
  }
}
