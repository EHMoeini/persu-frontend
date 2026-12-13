'use client';

import { useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '@/constants/query-keys.constant';
import { useAuthStore } from '@/stores/auth.store';

import {
    getFacilityAvailability,
    getPayment,
    getReservation,
    getReservations,
} from './bookings.client.endpoint';

/** Authenticated user's reservations list. */
export function useReservations() {
    const status = useAuthStore((state) => state.status);

    return useQuery({
        queryKey: QUERY_KEYS.RESERVATIONS,
        queryFn: getReservations,
        enabled: status === 'authenticated',
        retry: false,
    });
}

/** Single reservation owned by the authenticated user. */
export function useReservation(id: string) {
    const status = useAuthStore((state) => state.status);

    return useQuery({
        queryKey: QUERY_KEYS.RESERVATION_DETAIL(id),
        queryFn: () => getReservation(id),
        enabled: status === 'authenticated' && Boolean(id),
        retry: false,
    });
}

/** Public hourly slots for a facility on a Jalali date (`YYYY-MM-DD`). */
export function useFacilityAvailability(facilityId: string, date: string, sessions = 1) {
    return useQuery({
        queryKey: QUERY_KEYS.FACILITY_AVAILABILITY(facilityId, date, sessions),
        queryFn: () => getFacilityAvailability(facilityId, date, sessions),
        enabled: Boolean(facilityId && date && sessions >= 1),
        retry: false,
    });
}

/** Read-only payment status for a reservation's payment ID. */
export function usePayment(paymentId: string | null | undefined) {
    const status = useAuthStore((state) => state.status);

    return useQuery({
        queryKey: QUERY_KEYS.PAYMENT_DETAIL(paymentId ?? ''),
        queryFn: () => getPayment(paymentId ?? ''),
        enabled: status === 'authenticated' && Boolean(paymentId),
        retry: false,
    });
}
