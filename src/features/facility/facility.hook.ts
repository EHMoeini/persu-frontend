'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { QUERY_KEYS } from '@/constants/query-keys.constant';
import type { IMockReservationCreateInput } from '@/utils/mock-reservations.util';

import { createFacilityReservation, updateMeProfile } from './facility.client.endpoint';
import type { IReservationCreateInput } from './facility.models';

/**
 * Tracks whether the shell Footer is on screen. The sticky booking bar steps
 * aside for it so the footer links stay reachable.
 */
export function useFooterInView() {
    const [footerInView, setFooterInView] = useState(false);

    useEffect(() => {
        const footer = document.querySelector('footer');
        if (!footer) return;

        const observer = new IntersectionObserver(
            ([entry]) => setFooterInView(entry.isIntersecting),
            { threshold: 0 },
        );

        observer.observe(footer);
        return () => observer.disconnect();
    }, []);

    return footerInView;
}

/** PATCH /api/me and reconcile `PROFILE` + `AUTH_SESSION` caches. */
export function useUpdateMeProfile() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: QUERY_KEYS.PROFILE,
        mutationFn: async (nickName: string) => {
            const data = await updateMeProfile(nickName);
            queryClient.setQueryData(QUERY_KEYS.PROFILE, data);
            queryClient.setQueryData(QUERY_KEYS.AUTH_SESSION, data.user);
            return data;
        },
    });
}

/** POST /api/reservations (with mock fallback) and invalidate booking/availability caches. */
export function useCreateFacilityReservation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: QUERY_KEYS.RESERVATIONS,
        mutationFn: async ({
            input,
            facilityFallback,
            endTime,
        }: {
            input: IReservationCreateInput;
            facilityFallback: IMockReservationCreateInput['facility'];
            endTime?: string;
        }) => {
            const result = await createFacilityReservation(input, facilityFallback, endTime);
            void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.RESERVATIONS });
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.FACILITY_AVAILABILITY(
                    input.facility,
                    input.date,
                    input.sessions,
                ),
            });
            return result;
        },
    });
}
