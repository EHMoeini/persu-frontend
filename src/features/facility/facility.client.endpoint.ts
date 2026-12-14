'use client';

import { EXTERNAL_ENDPOINTS } from '@/constants/endpoints.constant';
import { httpClient } from '@/utils/http/http-client';
import { HttpError, isHttpError } from '@/utils/http/http-core';
import {
    getMockAvailability,
    getMockFacilityDetail,
    isMockFacilityId,
} from '@/utils/mock-catalog.util';
import {
    createMockReservation,
    type IMockReservationCreateInput,
} from '@/utils/mock-reservations.util';

import type {
    IAvailabilityResponse,
    ICreatedReservationResponse,
    IFacilityDetailResponse,
    IFacilityProfileResponse,
    IReservationCreateInput,
} from './facility.models';
import {
    availabilityResponseSchema,
    createdReservationResponseSchema,
    facilityDetailResponseSchema,
    facilityProfileResponseSchema,
    reservationCreateInputSchema,
} from './facility.schema';

const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';

/** GET /api/facilities/{facility_id} — public full facility detail. */
export async function getFacilityDetail(id: string): Promise<IFacilityDetailResponse> {
    if (USE_MOCKS && isMockFacilityId(id)) {
        const mock = getMockFacilityDetail(id);
        if (!mock) {
            throw new HttpError({
                method: 'GET',
                path: EXTERNAL_ENDPOINTS.FACILITY_DETAIL(id),
                url: EXTERNAL_ENDPOINTS.FACILITY_DETAIL(id),
                status: 404,
                statusText: 'Not Found',
                code: 'not_found',
            });
        }
        return facilityDetailResponseSchema.parse(mock);
    }

    const response = await httpClient.get<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.FACILITY_DETAIL(id)}`,
        undefined,
        { skipErrorRedirect: true },
    );

    return facilityDetailResponseSchema.parse(response);
}

/** GET /api/facilities/{facility_id}/availability — slots for one Jalali date and session count. */
export async function getFacilityAvailability(
    id: string,
    date: string,
    sessions = 1,
): Promise<IAvailabilityResponse> {
    const safeSessions = Math.max(1, Math.min(12, Math.floor(sessions || 1)));

    if (USE_MOCKS && isMockFacilityId(id)) {
        return availabilityResponseSchema.parse(getMockAvailability(id, date, safeSessions));
    }

    const params = new URLSearchParams({ date, sessions: String(safeSessions) });
    const response = await httpClient.get<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.FACILITY_AVAILABILITY(id)}?${params.toString()}`,
        undefined,
        { skipErrorRedirect: true },
    );

    return availabilityResponseSchema.parse(response);
}

/** GET /api/me — authenticated user's public profile. */
export async function getMeProfile(): Promise<IFacilityProfileResponse> {
    const response = await httpClient.get<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.PROFILE_ME}`,
        undefined,
        { auth: true, skipErrorRedirect: true },
    );

    return facilityProfileResponseSchema.parse(response);
}

/** PATCH /api/me — updates display name before booking when missing. */
export async function updateMeProfile(nickName: string): Promise<IFacilityProfileResponse> {
    const response = await httpClient.patch<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.PROFILE_ME}`,
        { nickName },
        undefined,
        { auth: true, skipErrorRedirect: true },
    );

    return facilityProfileResponseSchema.parse(response);
}

/** POST /api/reservations — creates a pending reservation (with mock fallback only when mocks enabled). */
export async function createFacilityReservation(
    input: IReservationCreateInput,
    facilityFallback: IMockReservationCreateInput['facility'],
    endTime?: string,
): Promise<ICreatedReservationResponse> {
    const payload = reservationCreateInputSchema.parse(input);

    if (USE_MOCKS && isMockFacilityId(payload.facility)) {
        return createdReservationResponseSchema.parse(
            createMockReservation({
                facility: facilityFallback,
                date: payload.date,
                startTime: payload.startTime,
                endTime,
                sessions: payload.sessions,
                players: payload.players,
            }),
        );
    }

    try {
        const response = await httpClient.post<unknown>(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.RESERVATIONS}`,
            payload,
            undefined,
            { auth: true, skipErrorRedirect: true },
        );

        return createdReservationResponseSchema.parse(response);
    } catch (error) {
        if (USE_MOCKS && (!isHttpError(error) || error.status === 404 || error.status >= 500)) {
            return createdReservationResponseSchema.parse(
                createMockReservation({
                    facility: facilityFallback,
                    date: payload.date,
                    startTime: payload.startTime,
                    endTime,
                    sessions: payload.sessions,
                    players: payload.players,
                }),
            );
        }
        throw error;
    }
}
