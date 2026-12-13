'use client';

import { useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '@/constants/query-keys.constant';

import {
    getFacilityAvailability,
    getFacilityDetail,
    getMeProfile,
} from './facility.client.endpoint';

/** Live facility metadata for `/facilities/[id]`. */
export function useFacilityDetail(id: string) {
    return useQuery({
        queryKey: QUERY_KEYS.FACILITY_DETAIL(id),
        queryFn: () => getFacilityDetail(id),
        enabled: Boolean(id),
        retry: false,
    });
}

/** Live Time Slots for one Jalali date (`YYYY-MM-DD`) and consecutive session count (1–12). */
export function useFacilityAvailability(id: string, date: string, sessions = 1) {
    return useQuery({
        queryKey: QUERY_KEYS.FACILITY_AVAILABILITY(id, date, sessions),
        queryFn: () => getFacilityAvailability(id, date, sessions),
        enabled: Boolean(id && date),
        retry: false,
    });
}

/** Authenticated user profile query for checking missing `nickName` before reservation. */
export function useMeProfile(enabled: boolean) {
    return useQuery({
        queryKey: QUERY_KEYS.PROFILE,
        queryFn: getMeProfile,
        enabled,
        retry: false,
    });
}
