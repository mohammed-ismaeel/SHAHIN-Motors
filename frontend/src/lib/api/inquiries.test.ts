import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  submitInquiry,
  submitAppointment,
  InquiryApiError,
  CreateInquiryInput,
  CreateAppointmentInput,
} from './inquiries';

describe('Inquiries & Appointments API Client', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  const validInquiryInput: CreateInquiryInput = {
    customerName: '  Alexander Wright  ',
    email: ' alexander@example.com ',
    phone: ' +1 555-0199 ',
    message: ' I would like to inquire about this vehicle. ',
    vehicleId: '  veh-uuid-1234  ',
    preferredContactMethod: 'WHATSAPP',
  };

  const validAppointmentInput: CreateAppointmentInput = {
    customerName: ' Lady Catherine Vance ',
    email: ' catherine@example.com ',
    phone: ' +1 555-9876 ',
    type: 'TEST_DRIVE',
    appointmentDate: ' 2026-11-05T10:00:00.000Z ',
    timeSlot: ' 10:00 AM - 11:30 AM ',
    vehicleId: ' veh-uuid-5678 ',
    notes: ' Please prepare the vehicle in Arctic Grey. ',
  };

  const mockInquiryResponse = {
    id: 'inq-uuid-001',
    vehicleId: 'veh-uuid-1234',
    customerName: 'Alexander Wright',
    email: 'alexander@example.com',
    phone: '+1 555-0199',
    message: 'I would like to inquire about this vehicle.',
    preferredContactMethod: 'WHATSAPP',
    status: 'PENDING',
    createdAt: '2026-10-23T20:00:00.000Z',
    updatedAt: '2026-10-23T20:00:00.000Z',
  };

  const mockAppointmentResponse = {
    id: 'apt-uuid-001',
    vehicleId: 'veh-uuid-5678',
    customerName: 'Lady Catherine Vance',
    email: 'catherine@example.com',
    phone: '+1 555-9876',
    type: 'TEST_DRIVE',
    appointmentDate: '2026-11-05T10:00:00.000Z',
    timeSlot: '10:00 AM - 11:30 AM',
    notes: 'Please prepare the vehicle in Arctic Grey.',
    status: 'REQUESTED',
    createdAt: '2026-10-23T20:00:00.000Z',
    updatedAt: '2026-10-23T20:00:00.000Z',
  };

  describe('submitInquiry', () => {
    it('formats payload correctly, trimming whitespace and sending POST to /inquiries', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => ({
          success: true,
          data: mockInquiryResponse,
          timestamp: '2026-10-23T20:00:00.000Z',
        }),
      } as Response);

      const result = await submitInquiry(validInquiryInput);

      expect(global.fetch).toHaveBeenCalledTimes(1);
      const [url, requestInit] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];

      expect(url).toContain('/inquiries');
      expect(requestInit.method).toBe('POST');
      expect(requestInit.headers['Content-Type']).toBe('application/json');

      const parsedBody = JSON.parse(requestInit.body as string);
      expect(parsedBody).toEqual({
        customerName: 'Alexander Wright',
        email: 'alexander@example.com',
        phone: '+1 555-0199',
        message: 'I would like to inquire about this vehicle.',
        vehicleId: 'veh-uuid-1234',
        preferredContactMethod: 'WHATSAPP',
      });

      expect(result.success).toBe(true);
      expect(result.data.id).toBe('inq-uuid-001');
      expect(result.data.status).toBe('PENDING');
    });

    it('correctly handles optional and omitted fields', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => ({
          success: true,
          data: { ...mockInquiryResponse, vehicleId: null, preferredContactMethod: 'EMAIL' },
          timestamp: '2026-10-23T20:00:00.000Z',
        }),
      } as Response);

      const minimalInput: CreateInquiryInput = {
        customerName: 'Marcus Sterling',
        email: 'marcus@example.com',
        phone: '+1 555-4321',
        message: 'General inquiry regarding bespoke vehicle sourcing.',
      };

      await submitInquiry(minimalInput);

      const [, requestInit] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      const parsedBody = JSON.parse(requestInit.body as string);

      expect(parsedBody.vehicleId).toBeUndefined();
      expect(parsedBody.preferredContactMethod).toBeUndefined();
      expect(parsedBody.honeypot).toBeUndefined();
    });

    it('traps honeypot submissions client-side without dispatching HTTP request', async () => {
      global.fetch = vi.fn();

      const botInput: CreateInquiryInput = {
        ...validInquiryInput,
        honeypot: 'spam-bot-token-value',
      };

      const result = await submitInquiry(botInput);

      expect(global.fetch).not.toHaveBeenCalled();
      expect(result.success).toBe(true);
      expect(result.isHoneypotTrapped).toBe(true);
      expect(result.data.id).toBe('synthetic-honeypot-inquiry');
    });

    it('throws InquiryApiError with validation details on HTTP 400 with array of error messages', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          success: false,
          statusCode: 400,
          timestamp: '2026-10-23T20:00:00.000Z',
          path: '/api/v1/inquiries',
          error: ['email must be an email', 'phone should not be empty'],
        }),
      } as Response);

      await expect(submitInquiry(validInquiryInput)).rejects.toThrow(InquiryApiError);
      await expect(submitInquiry(validInquiryInput)).rejects.toThrow(
        'email must be an email, phone should not be empty',
      );
    });

    it('throws InquiryApiError on HTTP 500 with single error message', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({
          success: false,
          statusCode: 500,
          timestamp: '2026-10-23T20:00:00.000Z',
          path: '/api/v1/inquiries',
          error: 'Internal server error',
        }),
      } as Response);

      await expect(submitInquiry(validInquiryInput)).rejects.toThrow('Internal server error');
    });

    it('throws InquiryApiError on malformed JSON response', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => {
          throw new Error('Unexpected token < in JSON');
        },
      } as unknown as Response);

      await expect(submitInquiry(validInquiryInput)).rejects.toThrow(
        /Invalid JSON response returned by inquiry service/,
      );
    });

    it('throws InquiryApiError on malformed response envelope structure', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: null, // missing expected inquiry record
        }),
      } as Response);

      await expect(submitInquiry(validInquiryInput)).rejects.toThrow(
        /Malformed API response structure from inquiry service/,
      );
    });

    it('throws InquiryApiError on network failure and does not retry', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Connection refused'));

      await expect(submitInquiry(validInquiryInput)).rejects.toThrow(InquiryApiError);
      await expect(submitInquiry(validInquiryInput)).rejects.toThrow(
        /Failed to reach inquiry service: Connection refused/,
      );

      // Verify no automatic retry occurred
      expect(global.fetch).toHaveBeenCalledTimes(2); // once for first expect, once for second expect
    });

    it('throws InquiryApiError on timeout error and explains uncertain outcome', async () => {
      const abortError = new Error('The operation was aborted');
      abortError.name = 'AbortError';
      global.fetch = vi.fn().mockRejectedValue(abortError);

      try {
        await submitInquiry(validInquiryInput);
        expect.fail('Should have thrown InquiryApiError');
      } catch (err) {
        expect(err).toBeInstanceOf(InquiryApiError);
        const apiErr = err as InquiryApiError;
        expect(apiErr.isTimeout).toBe(true);
        expect(apiErr.message).toContain('Inquiry request timed out after 10 seconds');
        expect(apiErr.message).toContain('submission outcome is uncertain');
      }
    });
  });

  describe('submitAppointment', () => {
    it('formats payload correctly, defaulting type to TEST_DRIVE if omitted', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => ({
          success: true,
          data: mockAppointmentResponse,
          timestamp: '2026-10-23T20:00:00.000Z',
        }),
      } as Response);

      const inputWithoutType: CreateAppointmentInput = {
        customerName: 'Catherine Vance',
        email: 'catherine@example.com',
        phone: '+1 555-9876',
        appointmentDate: '2026-11-05T10:00:00.000Z',
        timeSlot: '10:00 AM - 11:30 AM',
      };

      const result = await submitAppointment(inputWithoutType);

      expect(global.fetch).toHaveBeenCalledTimes(1);
      const [url, requestInit] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];

      expect(url).toContain('/appointments');
      expect(requestInit.method).toBe('POST');

      const parsedBody = JSON.parse(requestInit.body as string);
      expect(parsedBody.type).toBe('TEST_DRIVE');
      expect(parsedBody.notes).toBeUndefined();
      expect(parsedBody.vehicleId).toBeUndefined();
      expect(parsedBody.honeypot).toBeUndefined();

      expect(result.data.status).toBe('REQUESTED');
    });

    it('traps honeypot submissions client-side without dispatching HTTP request', async () => {
      global.fetch = vi.fn();

      const botInput: CreateAppointmentInput = {
        ...validAppointmentInput,
        honeypot: 'bot-field-filled',
      };

      const result = await submitAppointment(botInput);

      expect(global.fetch).not.toHaveBeenCalled();
      expect(result.success).toBe(true);
      expect(result.isHoneypotTrapped).toBe(true);
      expect(result.data.id).toBe('synthetic-honeypot-appointment');
      expect(result.data.status).toBe('REQUESTED');
    });

    it('throws InquiryApiError with validation messages on HTTP 400', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          success: false,
          statusCode: 400,
          timestamp: '2026-10-23T20:00:00.000Z',
          path: '/api/v1/appointments',
          error: 'Invalid appointment date format',
        }),
      } as Response);

      await expect(submitAppointment(validAppointmentInput)).rejects.toThrow(
        'Invalid appointment date format',
      );
    });

    it('throws InquiryApiError on timeout error explaining uncertain appointment status', async () => {
      const abortError = new Error('The operation was aborted');
      abortError.name = 'AbortError';
      global.fetch = vi.fn().mockRejectedValue(abortError);

      try {
        await submitAppointment(validAppointmentInput);
        expect.fail('Should have thrown InquiryApiError');
      } catch (err) {
        expect(err).toBeInstanceOf(InquiryApiError);
        const apiErr = err as InquiryApiError;
        expect(apiErr.isTimeout).toBe(true);
        expect(apiErr.message).toContain('Appointment request timed out after 10 seconds');
        expect(apiErr.message).toContain('submission outcome is uncertain');
      }
    });
  });

  describe('Privacy & PII Protection', () => {
    it('does not log customer PII or payloads to console.log, console.error, or console.warn', async () => {
      const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => ({
          success: true,
          data: mockInquiryResponse,
          timestamp: '2026-10-23T20:00:00.000Z',
        }),
      } as Response);

      await submitInquiry(validInquiryInput);

      // Verify no console log leaked customer name, email, phone, or message
      const allLoggedContent = [
        ...consoleLogSpy.mock.calls,
        ...consoleErrorSpy.mock.calls,
        ...consoleWarnSpy.mock.calls,
      ].flat().join(' ');

      expect(allLoggedContent).not.toContain('Alexander Wright');
      expect(allLoggedContent).not.toContain('alexander@example.com');
      expect(allLoggedContent).not.toContain('+1 555-0199');
      expect(allLoggedContent).not.toContain('I would like to inquire about this vehicle.');
    });

    it('does not leak customer PII when an error occurs', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      global.fetch = vi.fn().mockRejectedValue(new Error('Internal network error'));

      await expect(submitInquiry(validInquiryInput)).rejects.toThrow();

      const allLoggedContent = consoleErrorSpy.mock.calls.flat().join(' ');
      expect(allLoggedContent).not.toContain('Alexander Wright');
      expect(allLoggedContent).not.toContain('alexander@example.com');
    });
  });
});
