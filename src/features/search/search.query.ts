'use client';

import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '@/constants/query-keys.constant';

import { searchFacilities } from './search.client.endpoint';
import { SEARCH_PAGE_SIZE } from './search.logic';
import type { ISearchFacilitiesOptions } from './search.models';

/** Paginated live facility search for the debounced query and server-side filters. */
export function useFacilitySearch(query: string, options: ISearchFacilitiesOptions = {}) {
    const pageSize = options.pageSize ?? SEARCH_PAGE_SIZE;

    return useInfiniteQuery({
        queryKey: QUERY_KEYS.FACILITY_SEARCH({
            query,
            sport: options.sport,
            sort: options.sort,
            minRating: options.minRating,
            maxPrice: options.maxPrice,
            freeSlotsOnly: options.freeSlotsOnly,
            page: options.page,
        }),
        initialPageParam: options.page ?? 1,
        queryFn: ({ pageParam }) =>
            searchFacilities(query, {
                ...options,
                page: pageParam,
                pageSize,
            }),
        getNextPageParam: (lastPage, _allPages, lastPageParam) =>
            lastPage.next ? lastPageParam + 1 : undefined,
        placeholderData: keepPreviousData,
        retry: false,
    });
}
