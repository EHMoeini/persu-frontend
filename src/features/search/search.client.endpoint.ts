'use client';

import { EXTERNAL_ENDPOINTS } from '@/constants/endpoints.constant';
import { httpClient } from '@/utils/http/http-client';
import { searchMockFacilities } from '@/utils/mock-catalog.util';

import { buildFacilitySearchQueryParams } from './search.logic';
import type { IFacilityListResponse, ISearchFacilitiesOptions } from './search.models';
import { facilityListResponseSchema } from './search.schema';

const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';

/** GET /api/facilities — public facility search with server-side filters and optional mock mode. */
export async function searchFacilities(
    query: string,
    options: ISearchFacilitiesOptions = {},
): Promise<IFacilityListResponse> {
    const trimmedQuery = query.trim();
    const params = buildFacilitySearchQueryParams(trimmedQuery, options);
    const search = params.toString() ? `?${params.toString()}` : '';

    if (USE_MOCKS) {
        try {
            const response = await httpClient.get<unknown>(
                `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.FACILITIES_SEARCH}${search}`,
                undefined,
                { skipErrorRedirect: true },
            );
            // A valid 200 (even with zero results) is authoritative; mocks are offline-only.
            return facilityListResponseSchema.parse(response);
        } catch {
            // Fall through to mock catalog only when the live request fails.
            return facilityListResponseSchema.parse(searchMockFacilities(trimmedQuery, options));
        }
    }

    const response = await httpClient.get<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.FACILITIES_SEARCH}${search}`,
        undefined,
        { skipErrorRedirect: true },
    );

    return facilityListResponseSchema.parse(response);
}
