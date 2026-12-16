'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { QUERY_KEYS } from '@/constants/query-keys.constant';
import { useAuthStore, type TAuthStatus } from '@/stores/auth.store';

import {
    cancelReservation,
    createReservation,
    initiatePayment,
    submitMockPaymentOutcome,
    verifyPayment,
} from './bookings.client.endpoint';
import type { IPayment, IReservationCreateInput, IReservationWire } from './bookings.models';

/** Redirects unauthenticated visitors to `/user-check`, preserving the current return URL. */
export function useBookingsAuthGuard(): TAuthStatus {
    const router = useRouter();
    const status = useAuthStore((state) => state.status);

    useEffect(() => {
        if (status === 'unauthenticated') {
            const redirect = encodeURIComponent(
                `${window.location.pathname}${window.location.search}`,
            );
            router.replace(`/user-check?redirect=${redirect}`);
        }
    }, [status, router]);

    return status;
}

/** Creates a reservation and seeds/invalidates reservation caches. */
export function useCreateReservation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: QUERY_KEYS.RESERVATIONS,
        mutationFn: async (input: IReservationCreateInput) => {
            const data = await createReservation(input);
            queryClient.setQueryData(
                QUERY_KEYS.RESERVATION_DETAIL(data.reservation.id),
                data.reservation,
            );
            await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.RESERVATIONS });

            return data;
        },
    });
}

/** Cancels a reservation and updates the detail + list caches. */
export function useCancelReservation(id: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: [...QUERY_KEYS.RESERVATION_DETAIL(id), 'cancel'],
        mutationFn: async () => {
            const data = await cancelReservation(id);
            queryClient.setQueryData(QUERY_KEYS.RESERVATION_DETAIL(id), data);
            await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.RESERVATIONS });

            return data;
        },
    });
}

/** Resumes a pending reservation's payment session URL. */
export function useInitiatePayment(reservationId: string) {
    return useMutation({
        mutationKey: [...QUERY_KEYS.RESERVATION_DETAIL(reservationId), 'initiate-payment'],
        mutationFn: () => initiatePayment(reservationId),
    });
}

/** Refreshes server-side payment and reservation state. */
export function useVerifyPayment(paymentId: string, reservationId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: [...QUERY_KEYS.PAYMENT_DETAIL(paymentId), 'verify'],
        mutationFn: async (overridePaymentId?: string) => {
            const targetPaymentId = overridePaymentId ?? paymentId;
            const data = await verifyPayment(targetPaymentId);
            queryClient.setQueryData(QUERY_KEYS.PAYMENT_DETAIL(targetPaymentId), data.payment);
            queryClient.setQueryData(
                QUERY_KEYS.RESERVATION_DETAIL(reservationId),
                data.reservation,
            );
            await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.RESERVATIONS });

            return data;
        },
    });
}

export type TSubmitMockPaymentVariables =
    | 'success'
    | 'failed'
    | {
          outcome: 'success' | 'failed';
          reservation?: IReservationWire;
          payment?: IPayment | null;
      };

/** Submits a simulated gateway payment outcome and reconciles reservation + payment caches. */
export function useSubmitMockPaymentOutcome(id: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: [...QUERY_KEYS.RESERVATION_DETAIL(id), 'mock-payment'],
        mutationFn: async (variables: TSubmitMockPaymentVariables) => {
            const payload = typeof variables === 'string' ? { outcome: variables } : variables;
            const data = await submitMockPaymentOutcome(id, payload.outcome, {
                reservation: payload.reservation,
                payment: payload.payment,
            });
            queryClient.setQueryData(QUERY_KEYS.PAYMENT_DETAIL(data.payment.id), data.payment);
            queryClient.setQueryData(
                QUERY_KEYS.RESERVATION_DETAIL(data.reservation.id),
                data.reservation,
            );
            await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.RESERVATIONS });

            return data;
        },
    });
}
