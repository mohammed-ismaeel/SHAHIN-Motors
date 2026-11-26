import { env } from '../env';

/**
 * Supported customer contact channels.
 * Matches backend Swagger expectations while preserving strict type safety.
 */
export type PreferredContactMethod = 'EMAIL' | 'PHONE' | 'WHATSAPP';

/**
 * Appointment consultation types supported by the SHAHIN Motors concierge.
 * Matches Prisma AppointmentType enum.
 */
export type AppointmentType = 'TEST_DRIVE' | 'SHOWROOM_CONSULTATION' | 'TRADE_IN_VALUATION';

/**
 * Lifecycle status of customer inquiries.
 */
export type InquiryStatus = 'PENDING' | 'CONTACTED' | 'RESOLVED';

/**
 * Lifecycle status of customer appointments.
 * Submissions always begin in REQUESTED status pending concierge confirmation.
 */
export type AppointmentStatus = 'REQUESTED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';

/**
 * User input for vehicle inquiries and general contact requests.
 */
export interface CreateInquiryInput {
  customerName: string;
  email: string;
  phone: string;
  message: string;
  vehicleId?: string;
  preferredContactMethod?: PreferredContactMethod;
  /**
   * Client-only honeypot field. Must remain empty for genuine human submissions.
   * If filled, submission is trapped client-side without reaching the backend.
   */
  honeypot?: string;
}

/**
 * User input for VIP showroom appointments and test-drive requests.
 */
export interface CreateAppointmentInput {
  customerName: string;
  email: string;
  phone: string;
  type?: AppointmentType;
  /** ISO 8601 date string, e.g. "2026-11-05T10:00:00.000Z" */
  appointmentDate: string;
  timeSlot: string;
  vehicleId?: string;
  notes?: string;
  /**
   * Client-only honeypot field. Must remain empty for genuine human submissions.
   * If filled, submission is trapped client-side without reaching the backend.
   */
  honeypot?: string;
}

/**
 * Serialized Inquiry record returned by the backend service.
 */
export interface InquiryRecord {
  id: string;
  vehicleId: string | null;
  customerName: string;
  email: string;
  phone: string;
  message: string;
  preferredContactMethod: string;
  status: InquiryStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * Serialized Appointment record returned by the backend service.
 */
export interface AppointmentRecord {
  id: string;
  vehicleId: string | null;
  customerName: string;
  email: string;
  phone: string;
  type: AppointmentType;
  appointmentDate: string;
  timeSlot: string;
  notes: string | null;
  status: AppointmentStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * Standard API success response envelope.
 */
export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  timestamp: string;
  isHoneypotTrapped?: boolean;
}

/**
 * Standard API error response envelope returned by HttpExceptionFilter.
 */
export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  timestamp: string;
  path: string;
  error: string | string[];
}

/**
 * Specialized error class for inquiry and appointment operations.
 * Omits customer personal details from error messages to protect PII.
 */
export class InquiryApiError extends Error {
  public readonly statusCode?: number;
  public readonly isTimeout: boolean;
  public readonly isNetworkError: boolean;
  public readonly details?: unknown;

  constructor(
    message: string,
    options?: {
      statusCode?: number;
      isTimeout?: boolean;
      isNetworkError?: boolean;
      details?: unknown;
    },
  ) {
    super(message);
    this.name = 'InquiryApiError';
    this.statusCode = options?.statusCode;
    this.isTimeout = Boolean(options?.isTimeout);
    this.isNetworkError = Boolean(options?.isNetworkError);
    this.details = options?.details;
  }
}

/**
 * Maximum request duration before aborting (10,000 milliseconds).
 */
const REQUEST_TIMEOUT_MS = 10000;

/**
 * Resolves the configured base API URL without trailing slashes.
 */
function getApiBaseUrl(): string {
  const url = env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!url) {
    throw new InquiryApiError(
      'Configuration error: NEXT_PUBLIC_API_URL is missing or unconfigured.',
    );
  }
  return url.replace(/\/+$/, '');
}

/**
 * Creates an AbortSignal that aborts after a timeout, compatible across Node and modern browsers.
 */
function createTimeoutSignal(timeoutMs: number): { signal: AbortSignal; cleanup: () => void } {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    try {
      const signal = AbortSignal.timeout(timeoutMs);
      return { signal, cleanup: () => {} };
    } catch {
      // Fallback to AbortController if AbortSignal.timeout throws in mock environments
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error(`Request timed out after ${timeoutMs}ms`));
  }, timeoutMs);

  return {
    signal: controller.signal,
    cleanup: () => clearTimeout(timer),
  };
}

/**
 * Submits a customer inquiry for a vehicle or general concierge consultation.
 *
 * Privacy guarantee: Customer personal information is never logged.
 * Honeypot contract: If `honeypot` is filled, no HTTP request is dispatched.
 * Retry policy: Never retried automatically to prevent duplicate lead creation.
 */
export async function submitInquiry(
  input: CreateInquiryInput,
  fetchOptions?: RequestInit,
): Promise<ApiSuccessResponse<InquiryRecord>> {
  // 1. Honeypot check — client-only bot defense
  if (input.honeypot && input.honeypot.trim().length > 0) {
    return {
      success: true,
      data: {
        id: 'synthetic-honeypot-inquiry',
        vehicleId: input.vehicleId?.trim() || null,
        customerName: input.customerName.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        message: input.message.trim(),
        preferredContactMethod: input.preferredContactMethod || 'EMAIL',
        status: 'PENDING',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
      isHoneypotTrapped: true,
    };
  }

  // 2. Prepare normalized wire payload (honeypot is strictly excluded)
  const wirePayload: {
    customerName: string;
    email: string;
    phone: string;
    message: string;
    vehicleId?: string;
    preferredContactMethod?: PreferredContactMethod;
  } = {
    customerName: input.customerName.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    message: input.message.trim(),
  };

  if (input.vehicleId?.trim()) {
    wirePayload.vehicleId = input.vehicleId.trim();
  }

  if (input.preferredContactMethod) {
    wirePayload.preferredContactMethod = input.preferredContactMethod;
  }

  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}/inquiries`;

  // 3. Dispatch request with 10s timeout and safe signal cleanup
  const { signal: timeoutSignal, cleanup } = createTimeoutSignal(REQUEST_TIMEOUT_MS);
  let response: Response;

  try {
    response = await fetch(url, {
      ...fetchOptions,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(fetchOptions?.headers || {}),
      },
      body: JSON.stringify(wirePayload),
      signal: fetchOptions?.signal || timeoutSignal,
    });
  } catch (error: unknown) {
    const isTimeout =
      (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')) ||
      timeoutSignal.aborted;

    if (isTimeout) {
      throw new InquiryApiError(
        'Inquiry request timed out after 10 seconds. The submission outcome is uncertain; please do not resubmit immediately to avoid duplicate inquiries.',
        { isTimeout: true },
      );
    }

    const errorMsg = error instanceof Error ? error.message : 'Network request failed';
    throw new InquiryApiError(`Failed to reach inquiry service: ${errorMsg}`, {
      isNetworkError: true,
      details: error,
    });
  } finally {
    cleanup();
  }

  // 4. Handle HTTP error responses
  if (!response.ok) {
    let errorDetails: unknown;
    let message = `Inquiry submission failed with HTTP ${response.status}`;
    try {
      const errorJson = (await response.json()) as ApiErrorResponse;
      errorDetails = errorJson;
      if (errorJson.error) {
        message = Array.isArray(errorJson.error) ? errorJson.error.join(', ') : errorJson.error;
      }
    } catch {
      // Body was not JSON
    }
    throw new InquiryApiError(message, { statusCode: response.status, details: errorDetails });
  }

  // 5. Parse and validate success envelope
  let body: ApiSuccessResponse<InquiryRecord>;
  try {
    body = (await response.json()) as ApiSuccessResponse<InquiryRecord>;
  } catch (parseError: unknown) {
    throw new InquiryApiError('Invalid JSON response returned by inquiry service', {
      statusCode: response.status,
      details: parseError,
    });
  }

  if (!body || body.success !== true || !body.data || typeof body.data.id !== 'string') {
    throw new InquiryApiError('Malformed API response structure from inquiry service', {
      statusCode: response.status,
      details: body,
    });
  }

  return body;
}

/**
 * Submits a VIP appointment request for showroom consultations or vehicle test drives.
 *
 * Semantic notice: Appointments are received in REQUESTED status and require concierge confirmation.
 * Privacy guarantee: Customer personal information is never logged.
 * Honeypot contract: If `honeypot` is filled, no HTTP request is dispatched.
 * Retry policy: Never retried automatically to prevent duplicate appointment requests.
 */
export async function submitAppointment(
  input: CreateAppointmentInput,
  fetchOptions?: RequestInit,
): Promise<ApiSuccessResponse<AppointmentRecord>> {
  // 1. Honeypot check — client-only bot defense
  if (input.honeypot && input.honeypot.trim().length > 0) {
    return {
      success: true,
      data: {
        id: 'synthetic-honeypot-appointment',
        vehicleId: input.vehicleId?.trim() || null,
        customerName: input.customerName.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        type: input.type || 'TEST_DRIVE',
        appointmentDate: input.appointmentDate.trim(),
        timeSlot: input.timeSlot.trim(),
        notes: input.notes?.trim() || null,
        status: 'REQUESTED',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
      isHoneypotTrapped: true,
    };
  }

  // 2. Prepare normalized wire payload (honeypot is strictly excluded)
  const wirePayload: {
    customerName: string;
    email: string;
    phone: string;
    type: AppointmentType;
    appointmentDate: string;
    timeSlot: string;
    vehicleId?: string;
    notes?: string;
  } = {
    customerName: input.customerName.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    type: input.type || 'TEST_DRIVE',
    appointmentDate: input.appointmentDate.trim(),
    timeSlot: input.timeSlot.trim(),
  };

  if (input.vehicleId?.trim()) {
    wirePayload.vehicleId = input.vehicleId.trim();
  }

  if (input.notes?.trim()) {
    wirePayload.notes = input.notes.trim();
  }

  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}/appointments`;

  // 3. Dispatch request with 10s timeout and safe signal cleanup
  const { signal: timeoutSignal, cleanup } = createTimeoutSignal(REQUEST_TIMEOUT_MS);
  let response: Response;

  try {
    response = await fetch(url, {
      ...fetchOptions,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(fetchOptions?.headers || {}),
      },
      body: JSON.stringify(wirePayload),
      signal: fetchOptions?.signal || timeoutSignal,
    });
  } catch (error: unknown) {
    const isTimeout =
      (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')) ||
      timeoutSignal.aborted;

    if (isTimeout) {
      throw new InquiryApiError(
        'Appointment request timed out after 10 seconds. The submission outcome is uncertain; please do not resubmit immediately to avoid duplicate booking requests.',
        { isTimeout: true },
      );
    }

    const errorMsg = error instanceof Error ? error.message : 'Network request failed';
    throw new InquiryApiError(`Failed to reach appointment service: ${errorMsg}`, {
      isNetworkError: true,
      details: error,
    });
  } finally {
    cleanup();
  }

  // 4. Handle HTTP error responses
  if (!response.ok) {
    let errorDetails: unknown;
    let message = `Appointment request failed with HTTP ${response.status}`;
    try {
      const errorJson = (await response.json()) as ApiErrorResponse;
      errorDetails = errorJson;
      if (errorJson.error) {
        message = Array.isArray(errorJson.error) ? errorJson.error.join(', ') : errorJson.error;
      }
    } catch {
      // Body was not JSON
    }
    throw new InquiryApiError(message, { statusCode: response.status, details: errorDetails });
  }

  // 5. Parse and validate success envelope
  let body: ApiSuccessResponse<AppointmentRecord>;
  try {
    body = (await response.json()) as ApiSuccessResponse<AppointmentRecord>;
  } catch (parseError: unknown) {
    throw new InquiryApiError('Invalid JSON response returned by appointment service', {
      statusCode: response.status,
      details: parseError,
    });
  }

  if (!body || body.success !== true || !body.data || typeof body.data.id !== 'string') {
    throw new InquiryApiError('Malformed API response structure from appointment service', {
      statusCode: response.status,
      details: body,
    });
  }

  return body;
}
