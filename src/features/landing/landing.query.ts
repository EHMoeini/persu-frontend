'use client';

import { useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '@/constants/query-keys.constant';

import { getPopularFacilities } from './landing.client.endpoint';

/** Live facilities for the landing page carousel. */
export function usePopularFacilities() {
    return useQuery({
        queryKey: QUERY_KEYS.POPULAR_FACILITIES,
        queryFn: getPopularFacilities,
        retry: false,
    });
}
