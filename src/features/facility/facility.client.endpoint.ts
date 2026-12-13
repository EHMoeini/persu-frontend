'use client';

import { EXTERNAL_ENDPOINTS } from '@/constants/endpoints.constant';
import { httpClient } from '@/utils/http/http-client';

import type { IAvailabilityResponse, IFacilityDetailResponse } from './facility.models';
import { availabilityResponseSchema, facilityDetailResponseSchema } from './facility.schema';

/** GET /api/facilities/{facility_id} — public full facility detail. */
export async function getFacilityDetail(id: string): Promise<IFacilityDetailResponse> {
    const response = await httpClient.get<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.FACILITY_DETAIL(id)}`,
        undefined,
        { skipErrorRedirect: true },
    );

    return facilityDetailResponseSchema.parse(response);
}

/** GET /api/facilities/{facility_id}/availability — public slots for one Jalali date. */
export async function getFacilityAvailability(
    id: string,
    date: string,
): Promise<IAvailabilityResponse> {
    const params = new URLSearchParams({ date, sessions: '1' });
    const response = await httpClient.get<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.FACILITY_AVAILABILITY(id)}?${params.toString()}`,
        undefined,
        { skipErrorRedirect: true },
    );

    return availabilityResponseSchema.parse(response);
}
