'use client';

import { EXTERNAL_ENDPOINTS } from '@/constants/endpoints.constant';
import { HttpError } from '@/utils/http/http-core';
import { httpClient } from '@/utils/http/http-client';
import {
    getMockAvailability,
    getMockFacilityDetail,
    isMockFacilityId,
} from '@/utils/mock-catalog.util';
import {
    cancelMockReservation,
    completeMockPayment,
    createMockReservation,
    getMockPayment,
    getMockReservation,
    isMockId,
    listMockReservations,
    type IMockPayment,
    type IMockReservation,
} from '@/utils/mock-reservations.util';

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

function createNotFoundError(path: string, message: string): HttpError {
    return new HttpError({
        method: 'GET',
        path,
        url: path,
        status: 404,
        statusText: message,
        code: 'not_found',
    });
}

function toMockReservationRecord(reservation: IReservationWire): IMockReservation {
    return {
        ...reservation,
        confirmedAt: reservation.confirmedAt ?? null,
        cancelledAt: reservation.cancelledAt ?? null,
        cancellationReason: reservation.cancellationReason ?? '',
    };
}

function toMockPaymentRecord(payment: IPayment): IMockPayment {
    return {
        ...payment,
        paidAt: payment.paidAt ?? null,
    };
}

function matchesReservationParams(
    item: IReservationWire | IMockReservation,
    params: IReservationListParams,
): boolean {
    if (params.status && item.status !== params.status) return false;
    if (params.facility && item.facility.id !== params.facility) return false;
    if (params.date && item.date !== params.date) return false;
    return true;
}

function filterMockReservations(
    items: readonly IMockReservation[],
    params: IReservationListParams,
): IMockReservation[] {
    return items.filter((item) => matchesReservationParams(item, params));
}

const isMocksEnabled = () => process.env.NEXT_PUBLIC_USE_MOCKS === 'true';

function buildReservationListQuery(params: IReservationListParams): string {
    const searchParams = new URLSearchParams();

    if (params.status) searchParams.set('status', params.status);
    if (params.facility) searchParams.set('facility', params.facility);
    if (params.date) searchParams.set('date', params.date);
    if (params.page !== undefined) searchParams.set('page', String(params.page));
    if (params.page_size !== undefined) searchParams.set('page_size', String(params.page_size));

    return searchParams.toString();
}

function buildMockInitiateResponse(reservationId: string): IReservationCreateResponse {
    const reservation = getMockReservation(reservationId);
    if (!reservation) {
        throw createNotFoundError(
            EXTERNAL_ENDPOINTS.RESERVATION_DETAIL(reservationId),
            'Mock reservation not found',
        );
    }

    const payment = reservation.paymentId ? getMockPayment(reservation.paymentId) : null;
    if (!payment) {
        throw createNotFoundError(EXTERNAL_ENDPOINTS.PAYMENTS_INITIATE, 'Mock payment not found');
    }

    return reservationCreateResponseSchema.parse({
        reservation,
        payment,
        paymentUrl: `/bookings/${reservation.id}/payment?mock=1`,
    });
}

function buildMockVerifyResponse(paymentId: string): IPaymentCallbackResponse {
    const payment = getMockPayment(paymentId);
    const reservation = listMockReservations().find((item) => item.paymentId === paymentId);
    if (!payment || !reservation) {
        throw createNotFoundError(
            EXTERNAL_ENDPOINTS.PAYMENT_VERIFY(paymentId),
            'Mock payment not found',
        );
    }

    return paymentCallbackResponseSchema.parse({ payment, reservation });
}

/** GET /api/reservations — authenticated user's reservations (merged with local mocks only when enabled). */
export async function getReservations(
    params: IReservationListParams = {},
): Promise<IPaginatedReservationResponse> {
    const query = buildReservationListQuery(params);
    const url = `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.RESERVATIONS}${query ? `?${query}` : ''}`;

    if (!isMocksEnabled()) {
        const response = await httpClient.get<unknown>(url, undefined, { auth: true });
        return paginatedReservationResponseSchema.parse(response);
    }

    const allMocks = listMockReservations();
    const filteredMocks = filterMockReservations(allMocks, params);

    try {
        const response = await httpClient.get<unknown>(url, undefined, { auth: true });

        const parsed = paginatedReservationResponseSchema.parse(response);
        if (allMocks.length === 0 || (params.page !== undefined && params.page > 1)) {
            return parsed;
        }

        const mockById = new Map(allMocks.map((item) => [item.id, item]));
        const reconciledResults = parsed.results
            .map((item) => {
                const localOverride =
                    item.status === 'pending_payment' ? mockById.get(item.id) : undefined;
                return localOverride ? reservationWireSchema.parse(localOverride) : item;
            })
            .filter((item) => matchesReservationParams(item, params));

        const liveIds = new Set(parsed.results.map((item) => item.id));
        const extraMocks = filteredMocks
            .filter((item) => !liveIds.has(item.id))
            .map((item) => reservationWireSchema.parse(item));

        if (extraMocks.length === 0) {
            return {
                ...parsed,
                results: reconciledResults,
            };
        }

        const merged = [...extraMocks, ...reconciledResults].sort(
            (a, b) => b.startAt.localeCompare(a.startAt) || b.createdAt.localeCompare(a.createdAt),
        );

        return {
            ...parsed,
            count: parsed.count + extraMocks.length,
            results: merged,
        };
    } catch (error) {
        if (allMocks.length > 0) {
            return {
                count: filteredMocks.length,
                next: null,
                previous: null,
                results: filteredMocks.map((item) => reservationWireSchema.parse(item)),
            };
        }

        throw error;
    }
}

/** GET /api/reservations/{id} — single reservation details (live, or local mock when enabled). */
export async function getReservation(id: string): Promise<IReservationWire> {
    if (!isMocksEnabled()) {
        const response = await httpClient.get<unknown>(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.RESERVATION_DETAIL(id)}`,
            undefined,
            { auth: true, skipErrorRedirect: true },
        );
        return reservationWireSchema.parse(response);
    }

    if (isMockId(id)) {
        const mock = getMockReservation(id);
        if (!mock) {
            throw createNotFoundError(
                EXTERNAL_ENDPOINTS.RESERVATION_DETAIL(id),
                'Mock reservation not found',
            );
        }

        return reservationWireSchema.parse(mock);
    }

    try {
        const response = await httpClient.get<unknown>(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.RESERVATION_DETAIL(id)}`,
            undefined,
            { auth: true, skipErrorRedirect: true },
        );

        const parsed = reservationWireSchema.parse(response);
        if (parsed.status === 'pending_payment') {
            const mock = getMockReservation(id);
            if (mock) return reservationWireSchema.parse(mock);
        }

        return parsed;
    } catch (error) {
        const mock = getMockReservation(id);
        if (mock) return reservationWireSchema.parse(mock);
        throw error;
    }
}

export const getReservationDetail = getReservation;

/** POST /api/reservations — creates a pending reservation and initiates payment. */
export async function createReservation(
    input: IReservationCreateInput,
): Promise<IReservationCreateResponse> {
    const payload = reservationCreateInputSchema.parse(input);

    if (isMocksEnabled() && isMockFacilityId(payload.facility)) {
        const detail = getMockFacilityDetail(payload.facility);
        const created = createMockReservation({
            facility: {
                id: payload.facility,
                name: detail?.name ?? 'مجموعه ورزشی',
                type: detail?.type,
                city: detail?.city,
                picture: detail?.picture,
                price: detail?.price,
            },
            date: payload.date,
            startTime: payload.startTime,
            sessions: payload.sessions,
            players: payload.players,
        });

        return reservationCreateResponseSchema.parse(created);
    }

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
    if (!isMocksEnabled()) {
        const response = await httpClient.post<unknown>(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.RESERVATION_CANCEL(id)}`,
            undefined,
            undefined,
            { auth: true, skipErrorRedirect: true },
        );
        return reservationWireSchema.parse(response);
    }

    if (isMockId(id)) {
        try {
            return reservationWireSchema.parse(cancelMockReservation(id));
        } catch {
            throw createNotFoundError(
                EXTERNAL_ENDPOINTS.RESERVATION_CANCEL(id),
                'Mock reservation not found',
            );
        }
    }

    try {
        const response = await httpClient.post<unknown>(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.RESERVATION_CANCEL(id)}`,
            undefined,
            undefined,
            { auth: true, skipErrorRedirect: true },
        );

        const parsed = reservationWireSchema.parse(response);
        if (getMockReservation(id)) {
            cancelMockReservation(id);
        }

        return parsed;
    } catch (error) {
        if (getMockReservation(id)) {
            return reservationWireSchema.parse(cancelMockReservation(id));
        }
        throw error;
    }
}

/** GET /api/facilities/{id}/availability — public hourly slots for a Jalali date. */
export async function getFacilityAvailability(
    facilityId: string,
    date: string,
    sessions = 1,
): Promise<IAvailabilityResponse> {
    if (isMocksEnabled() && isMockFacilityId(facilityId)) {
        return availabilityResponseSchema.parse(getMockAvailability(facilityId, date, sessions));
    }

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
    if (!isMocksEnabled()) {
        const response = await httpClient.post<unknown>(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.PAYMENTS_INITIATE}`,
            { reservationId },
            undefined,
            { auth: true, skipErrorRedirect: true },
        );
        return reservationCreateResponseSchema.parse(response);
    }

    if (isMockId(reservationId)) {
        return buildMockInitiateResponse(reservationId);
    }

    try {
        const response = await httpClient.post<unknown>(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.PAYMENTS_INITIATE}`,
            { reservationId },
            undefined,
            { auth: true, skipErrorRedirect: true },
        );

        return reservationCreateResponseSchema.parse(response);
    } catch (error) {
        if (getMockReservation(reservationId)) {
            return buildMockInitiateResponse(reservationId);
        }
        throw error;
    }
}

/** GET /api/payments/{id} — read-only payment state. */
export async function getPayment(paymentId: string): Promise<IPayment> {
    if (!isMocksEnabled()) {
        const response = await httpClient.get<unknown>(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.PAYMENT_DETAIL(paymentId)}`,
            undefined,
            { auth: true, skipErrorRedirect: true },
        );
        return paymentSchema.parse(response);
    }

    if (isMockId(paymentId)) {
        const payment = getMockPayment(paymentId);
        if (!payment) {
            throw createNotFoundError(
                EXTERNAL_ENDPOINTS.PAYMENT_DETAIL(paymentId),
                'Mock payment not found',
            );
        }

        return paymentSchema.parse(payment);
    }

    try {
        const response = await httpClient.get<unknown>(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.PAYMENT_DETAIL(paymentId)}`,
            undefined,
            { auth: true, skipErrorRedirect: true },
        );

        const parsed = paymentSchema.parse(response);
        if (parsed.status === 'initiated') {
            const mock = getMockPayment(paymentId);
            if (mock) return paymentSchema.parse(mock);
        }

        return parsed;
    } catch (error) {
        const mock = getMockPayment(paymentId);
        if (mock) return paymentSchema.parse(mock);
        throw error;
    }
}

export const getPaymentDetail = getPayment;

/** POST /api/payments/{id}/verify — refreshes server-side payment and reservation state. */
export async function verifyPayment(paymentId: string): Promise<IPaymentCallbackResponse> {
    if (!isMocksEnabled()) {
        const response = await httpClient.post<unknown>(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.PAYMENT_VERIFY(paymentId)}`,
            undefined,
            undefined,
            { auth: true, skipErrorRedirect: true },
        );
        return paymentCallbackResponseSchema.parse(response);
    }

    if (isMockId(paymentId)) {
        return buildMockVerifyResponse(paymentId);
    }

    try {
        const response = await httpClient.post<unknown>(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.PAYMENT_VERIFY(paymentId)}`,
            undefined,
            undefined,
            { auth: true, skipErrorRedirect: true },
        );

        return paymentCallbackResponseSchema.parse(response);
    } catch (error) {
        if (getMockPayment(paymentId)) {
            return buildMockVerifyResponse(paymentId);
        }
        throw error;
    }
}

export interface IMockPaymentOutcomeContext {
    reservation?: IReservationWire;
    payment?: IPayment | null;
}

/** Completes a mocked payment gateway attempt for a reservation or payment ID. */
export async function submitMockPaymentOutcome(
    id: string,
    outcome: 'success' | 'failed',
    context?: IMockPaymentOutcomeContext,
): Promise<IPaymentCallbackResponse> {
    if (!isMocksEnabled()) {
        throw createNotFoundError(EXTERNAL_ENDPOINTS.PAYMENT_VERIFY(id), 'Mocks are disabled');
    }

    try {
        const seed = context?.reservation
            ? {
                  reservation: toMockReservationRecord(context.reservation),
                  payment: context.payment ? toMockPaymentRecord(context.payment) : null,
              }
            : undefined;
        const result = completeMockPayment(id, outcome, seed);
        return paymentCallbackResponseSchema.parse(result);
    } catch {
        throw createNotFoundError(
            EXTERNAL_ENDPOINTS.PAYMENT_VERIFY(id),
            'Mock reservation or payment not found',
        );
    }
}
