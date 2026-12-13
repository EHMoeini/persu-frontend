'use client';

import { EXTERNAL_ENDPOINTS } from '@/constants/endpoints.constant';
import { httpClient } from '@/utils/http/http-client';

import type {
    IAvailabilityResponse,
    IPaginatedReservationResponse,
    IPayment,
    IPaymentCallbackResponse,
    IReservationCreateInput,
    IReservationCreateResponse,
    IReservationWire,
} from './bookings.models';
import {
    availabilityResponseSchema,
    paginatedReservationResponseSchema,
    paymentCallbackResponseSchema,
    paymentSchema,
    reservationCreateInputSchema,
    reservationCreateResponseSchema,
    reservationWireSchema,
} from './bookings.schema';

/** GET /api/reservations — authenticated user's reservations, newest first. */
export async function getReservations(): Promise<IPaginatedReservationResponse> {
    const query = new URLSearchParams({ page_size: '100' }).toString();
    const response = await httpClient.get<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.RESERVATIONS}?${query}`,
        undefined,
        { auth: true },
    );

    return paginatedReservationResponseSchema.parse(response);
}

/** GET /api/reservations/{id} — single reservation details. */
export async function getReservation(id: string): Promise<IReservationWire> {
    const response = await httpClient.get<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.RESERVATION_DETAIL(id)}`,
        undefined,
        { auth: true, skipErrorRedirect: true },
    );

    return reservationWireSchema.parse(response);
}

/** POST /api/reservations — creates a pending reservation and initiates payment. */
export async function createReservation(
    input: IReservationCreateInput,
): Promise<IReservationCreateResponse> {
    const payload = reservationCreateInputSchema.parse(input);
    const response = await httpClient.post<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.RESERVATIONS}`,
        payload,
        undefined,
        { auth: true, skipErrorRedirect: true },
    );

    return reservationCreateResponseSchema.parse(response);
}

/** POST /api/reservations/{id}/cancel — cancels a reservation and releases its slots. */
export async function cancelReservation(id: string): Promise<IReservationWire> {
    const response = await httpClient.post<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.RESERVATION_CANCEL(id)}`,
        undefined,
        undefined,
        { auth: true, skipErrorRedirect: true },
    );

    return reservationWireSchema.parse(response);
}

/** GET /api/facilities/{id}/availability — public hourly slots for a Jalali date. */
export async function getFacilityAvailability(
    facilityId: string,
    date: string,
    sessions = 1,
): Promise<IAvailabilityResponse> {
    const query = new URLSearchParams({
        date,
        sessions: String(sessions),
    }).toString();

    const response = await httpClient.get<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.FACILITY_AVAILABILITY(facilityId)}?${query}`,
        undefined,
        { skipErrorRedirect: true },
    );

    return availabilityResponseSchema.parse(response);
}

/** POST /api/payments/initiate — resumes an existing pending payment URL. */
export async function initiatePayment(reservationId: string): Promise<IReservationCreateResponse> {
    const response = await httpClient.post<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.PAYMENTS_INITIATE}`,
        { reservationId },
        undefined,
        { auth: true, skipErrorRedirect: true },
    );

    return reservationCreateResponseSchema.parse(response);
}

/** GET /api/payments/{id} — read-only payment state. */
export async function getPayment(paymentId: string): Promise<IPayment> {
    const response = await httpClient.get<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.PAYMENT_DETAIL(paymentId)}`,
        undefined,
        { auth: true, skipErrorRedirect: true },
    );

    return paymentSchema.parse(response);
}

/** POST /api/payments/{id}/verify — refreshes server-side payment and reservation state. */
export async function verifyPayment(paymentId: string): Promise<IPaymentCallbackResponse> {
    const response = await httpClient.post<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.PAYMENT_VERIFY(paymentId)}`,
        undefined,
        undefined,
        { auth: true, skipErrorRedirect: true },
    );

    return paymentCallbackResponseSchema.parse(response);
}
