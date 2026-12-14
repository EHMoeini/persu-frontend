'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { QUERY_KEYS } from '@/constants/query-keys.constant';

import { createFacilityReservation, updateMeProfile } from './facility.client.endpoint';
import type { IReservationCreateInput } from './facility.models';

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

/** POST /api/reservations and invalidate booking/availability caches. */
export function useCreateFacilityReservation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: QUERY_KEYS.RESERVATIONS,
        mutationFn: async (input: IReservationCreateInput) => {
            const result = await createFacilityReservation(input);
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
