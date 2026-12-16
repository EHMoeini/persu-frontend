'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

import { useBookingsAuthGuard } from '../bookings.hook';
import { parsePaymentReturnParams } from '../bookings.logic';
import { useReservationByPaymentAuthority } from '../bookings.query';

import { BookingsErrorState, BookingsLoadingState } from './bookings-state';
import { PaymentScreen } from './payment-screen';

/** `/payment` entry: renders provider results and resolves mock-gateway authority landings. */
export function PaymentEntryScreen() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const authStatus = useBookingsAuthGuard();
    const params = parsePaymentReturnParams(searchParams);
    const authorityLookupEnabled = !params.reservationId && Boolean(params.authority);
    const {
        data: matchedReservation,
        isLoading: isResolving,
        isError: isResolveError,
        refetch,
    } = useReservationByPaymentAuthority(authorityLookupEnabled ? params.authority : null);

    useEffect(() => {
        if (!matchedReservation) return;
        const query = searchParams.toString();
        router.replace(
            `/bookings/${matchedReservation.id}/payment${query ? `?${query}` : ''}`,
        );
    }, [matchedReservation, router, searchParams]);

    if (params.reservationId) {
        return <PaymentScreen id={params.reservationId} />;
    }

    if (!params.authority) {
        return (
            <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
                <BookingsErrorState message="اطلاعات پرداخت ناقص است." />
            </main>
        );
    }

    if (authStatus !== 'authenticated' || isResolving || matchedReservation) {
        return (
            <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
                <BookingsLoadingState />
            </main>
        );
    }

    return (
        <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
            <BookingsErrorState
                message={
                    isResolveError
                        ? 'خطا در بررسی وضعیت پرداخت. لطفاً دوباره تلاش کنید.'
                        : 'رزرو یا پرداخت مورد نظر پیدا نشد.'
                }
                onRetry={() => void refetch()}
            />
        </main>
    );
}
