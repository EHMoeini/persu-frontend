'use client';

import { useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '@/constants/query-keys.constant';

import { getFacilityAvailability, getFacilityDetail } from './facility.client.endpoint';

/** Live facility metadata for `/facilities/[id]`. */
export function useFacilityDetail(id: string) {
    return useQuery({
        queryKey: QUERY_KEYS.FACILITY_DETAIL(id),
        queryFn: () => getFacilityDetail(id),
        enabled: Boolean(id),
        retry: false,
    });
}

/** Live 1-hour Time Slots for one Jalali date (`YYYY-MM-DD`). */
export function useFacilityAvailability(id: string, date: string) {
    return useQuery({
        queryKey: QUERY_KEYS.FACILITY_AVAILABILITY(id, date),
        queryFn: () => getFacilityAvailability(id, date),
        enabled: Boolean(id && date),
        retry: false,
    });
}
