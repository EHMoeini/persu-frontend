'use client';

import { EXTERNAL_ENDPOINTS } from '@/constants/endpoints.constant';
import { httpClient } from '@/utils/http/http-client';
import { searchMockFacilities } from '@/utils/mock-catalog.util';

import type { ILandingFacilityListResponse } from './landing.models';
import { landingFacilityListSchema } from './landing.schema';

/** GET /api/facilities?page_size=6 — public list for the landing carousel with mock fallback. */
export async function getPopularFacilities(): Promise<ILandingFacilityListResponse> {
    try {
        const response = await httpClient.get<unknown>(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.FACILITIES_SEARCH}?page_size=6`,
            undefined,
            { skipErrorRedirect: true },
        );
        const parsed = landingFacilityListSchema.parse(response);
        if (parsed.results.length > 0) return parsed;
    } catch {
        // Fall through to mock catalog when live API is unavailable or empty.
    }

    return landingFacilityListSchema.parse(searchMockFacilities('', { page: 1, pageSize: 6 }));
}
