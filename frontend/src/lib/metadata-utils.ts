/**
 * Metadata sanitization utility for public-facing vehicle pages.
 * Strips development fixture markers such as [DEV-TEST] and [DEV-TEST FIXTURE]
 * case-insensitively, normalizes repeated whitespace, and trims the result.
 */
export function sanitizeMetadataText(text?: string | null): string {
  if (!text || typeof text !== 'string') return '';

  return text
    // Remove specific development marker tokens case-insensitively
    .replace(/\[\s*(?:DEV-TEST(?:\s+FIXTURE)?|بيانات تجريبية للمطورين)\s*\]/gi, '')
    // Normalize repeated whitespace (spaces, tabs, newlines) to a single space
    .replace(/\s+/g, ' ')
    .trim();
}
