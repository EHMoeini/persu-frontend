'use client';

import { EXTERNAL_ENDPOINTS } from '@/constants/endpoints.constant';
import { httpClient } from '@/utils/http/http-client';
import { searchMockFacilities } from '@/utils/mock-catalog.util';

import type { IFacilityListResponse, ISearchFacilitiesOptions } from './search.models';
import { facilityListResponseSchema } from './search.schema';

/** GET /api/facilities — public facility search with OpenAPI params and mock fallback. */
export async function searchFacilities(
    query: string,
    options: ISearchFacilitiesOptions = {},
): Promise<IFacilityListResponse> {
    const trimmedQuery = query.trim();
    const params = new URLSearchParams();

    if (trimmedQuery) params.set('q', trimmedQuery);
    if (options.city?.trim()) params.set('city', options.city.trim());
    if (options.type?.trim()) params.set('type', options.type.trim());
    if (options.page !== undefined) params.set('page', String(options.page));
    if (options.pageSize !== undefined) params.set('page_size', String(options.pageSize));

    const search = params.toString() ? `?${params.toString()}` : '';

    try {
        const response = await httpClient.get<unknown>(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.FACILITIES_SEARCH}${search}`,
            undefined,
            { skipErrorRedirect: true },
        );
        const parsed = facilityListResponseSchema.parse(response);
        if (parsed.results.length > 0) return parsed;
    } catch {
        // Fall through to mock catalog when live API is unavailable or unseeded.
    }

    return facilityListResponseSchema.parse(searchMockFacilities(trimmedQuery, options));
}
