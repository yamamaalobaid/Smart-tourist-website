import apiClient from './api';
import { trackEvent } from './analytics';

export type BookingCreatePayload = {
  placeId: string;
  startDate: string;
  endDate: string;
  guests?: number;
  notes?: string;
  serviceType?: string;
  serviceDetails?: Record<string, string | number>;
};

export type BookingRecord = {
  id: string;
  bookingNumber: string;
  placeId: string;
  placeName: string;
  startDate: string;
  endDate: string;
  bookingDate: string;
  guests: number;
  numberOfGuests: number;
  totalPrice: number;
  totalAmount: number;
  currency: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  serviceStatus?: string;
  paymentStatus: 'pending' | 'submitted' | 'paid' | 'failed' | 'refunded' | string;
  paymentMethod?: string;
  transactionId?: string;
  paymentQrImage?: string | null;
  paymentApp?: string | null;
  paymentAccount?: string | null;
  paymentNote?: string | null;
  notes: string;
  specialRequests?: string;
  providerMessage?: string | null;
  cancellationReason?: string | null;
  serviceDetails?: Record<string, string | number>;
  createdAt: string;
};

export const bookingService = {
  create: async (payload: BookingCreatePayload) => {
    const body = {
      placeId: payload.placeId,
      serviceType: payload.serviceType || 'tour',
      startDate: payload.startDate,
      endDate: payload.endDate,
      guests: payload.guests ?? 1,
      notes: payload.notes ?? '',
      serviceDetails: payload.serviceDetails ?? {},
    };

    const resp = await apiClient.post<{ data: BookingRecord }>('/bookings', body);
    const booking = resp.data.data || (resp.data as unknown as BookingRecord);
    trackEvent('booking_created', '/bookings', { serviceType: payload.serviceType || 'tour' });
    return booking;
  },

  list: async () => {
    const resp = await apiClient.get<{ data: BookingRecord[] }>('/bookings');
    return resp.data.data || [];
  },

  cancel: async (bookingId: string, cancellationReason?: string) => {
    const resp = await apiClient.put<{ data: BookingRecord }>(`/bookings/${bookingId}/cancel`, {
      cancellationReason: cancellationReason || null,
    });
    return resp.data.data || (resp.data as unknown as BookingRecord);
  },

  submitShamCashTransfer: async (bookingId: string, transferCode: string) => {
    const resp = await apiClient.post<{ data: BookingRecord }>(`/bookings/${bookingId}/sham-cash-transfer`, { transferCode });
    return resp.data.data;
  },

  createStripeSession: async (bookingId: string) => {
    const resp = await apiClient.post<{ data: { sessionId: string; url: string | null } }>('/payments/create-session', { bookingId });
    return resp.data.data;
  },
};

export default bookingService;
