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
    IReservationListParams,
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

function buildReservationListQuery(params: IReservationListParams): string {
    const searchParams = new URLSearchParams();

    if (params.status) searchParams.set('status', params.status);
    if (params.facility) searchParams.set('facility', params.facility);
    if (params.date) searchParams.set('date', params.date);
    if (params.page !== undefined) searchParams.set('page', String(params.page));
    if (params.page_size !== undefined) searchParams.set('page_size', String(params.page_size));

    return searchParams.toString();
}

/** GET /api/reservations — authenticated user's reservations. */
export async function getReservations(
    params: IReservationListParams = {},
): Promise<IPaginatedReservationResponse> {
    const query = buildReservationListQuery(params);
    const url = `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.RESERVATIONS}${query ? `?${query}` : ''}`;
    const response = await httpClient.get<unknown>(url, undefined, { auth: true });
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

export const getReservationDetail = getReservation;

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

/** Finds a pending reservation owned by the user whose payment authority matches. */
export async function getReservationByPaymentAuthority(
    authority: string,
): Promise<IReservationWire | null> {
    // shortcut: scans the first 100 pending reservations; paginate if a user can exceed that.
    const list = await getReservations({ status: 'pending_payment', page_size: 100 });
    for (const reservation of list.results) {
        if (!reservation.paymentId) continue;
        try {
            const payment = await getPayment(reservation.paymentId);
            if (payment.authority === authority) return reservation;
        } catch {
            // Skip payments that are no longer visible to this user.
        }
    }
    return null;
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

export const getPaymentDetail = getPayment;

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
