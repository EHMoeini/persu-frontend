'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '@/constants/query-keys.constant';

import type { ISearchFacilitiesOptions } from './search.models';
import { searchFacilities } from './search.client.endpoint';

/** Live facility search for the debounced query. */
export function useFacilitySearch(query: string, options?: ISearchFacilitiesOptions) {
    return useQuery({
        queryKey: QUERY_KEYS.FACILITY_SEARCH(query, options?.page, options?.city, options?.type),
        queryFn: () => searchFacilities(query, options),
        placeholderData: keepPreviousData,
        retry: false,
    });
}
