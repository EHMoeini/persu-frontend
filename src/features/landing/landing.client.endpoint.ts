'use client';

import { EXTERNAL_ENDPOINTS } from '@/constants/endpoints.constant';
import { httpClient } from '@/utils/http/http-client';

import type { ILandingFacilityListResponse } from './landing.models';
import { landingFacilityListSchema } from './landing.schema';

/** GET /api/facilities?page_size=6 — public list for the landing carousel. */
export async function getPopularFacilities(): Promise<ILandingFacilityListResponse> {
    const response = await httpClient.get<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.FACILITIES_SEARCH}?page_size=6`,
        undefined,
        { skipErrorRedirect: true },
    );

    return landingFacilityListSchema.parse(response);
}
