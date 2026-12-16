'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';

import { useBookingsAuthGuard } from '../bookings.hook';
import {
    countReservations,
    DEFAULT_RESERVATION_RANGE,
    filterReservations,
    mapReservation,
} from '../bookings.logic';
import type { IReservationWire, TReservationRange } from '../bookings.models';
import { useInfiniteReservations } from '../bookings.query';

import { BookingsEmptyState } from './bookings-empty-state';
import { BookingsRangeFilter } from './bookings-range-filter';
import { BookingsErrorState, BookingsLoadingState, toBookingErrorMessage } from './bookings-state';
import { BookingsSummaryCard } from './bookings-summary-card';
import { BookingsSupportCard } from './bookings-support-card';
import { ReservationCard } from './reservation-card';

function dedupeReservations(pages: readonly { results: IReservationWire[] }[]): IReservationWire[] {
    const seen = new Set<string>();
    const items: IReservationWire[] = [];

    for (const page of pages) {
        for (const item of page.results) {
            if (!seen.has(item.id)) {
                seen.add(item.id);
                items.push(item);
            }
        }
    }

    return items;
}

/** The «رزروهای من» screen: history summary, date window, and reservation cards. */
export function BookingsScreen() {
    const authStatus = useBookingsAuthGuard();
    const [range, setRange] = useState<TReservationRange>(DEFAULT_RESERVATION_RANGE);
    const {
        data,
        isLoading,
        isError,
        error,
        refetch,
        hasNextPage,
        isFetchingNextPage,
        isFetchNextPageError,
        fetchNextPage,
    } = useInfiniteReservations();

    const mapped = data ? dedupeReservations(data.pages).map(mapReservation) : [];
    const reservations = mapped.length > 0 ? filterReservations(mapped, range) : [];
    const counts = countReservations(reservations);

    const showLoading = authStatus !== 'authenticated' || isLoading;

    return (
        <div className="flex w-full flex-col gap-3.5 px-4 pt-2 pb-6">
            <h1 className="sr-only">رزروهای من</h1>

            {showLoading ? (
                <BookingsLoadingState />
            ) : isError ? (
                <BookingsErrorState
                    message={toBookingErrorMessage(error)}
                    onRetry={() => refetch()}
                    backHref=""
                />
            ) : (
                <>
                    <BookingsSummaryCard counts={counts} />

                    <div className="flex flex-col gap-3.5">
                        <BookingsRangeFilter range={range} onChange={setRange} />

                        {reservations.length > 0 ? (
                            <div className="flex flex-col gap-3">
                                {reservations.map((reservation) => (
                                    <ReservationCard
                                        key={reservation.id}
                                        reservation={reservation}
                                    />
                                ))}
                            </div>
                        ) : (
                            <BookingsEmptyState />
                        )}

                        {isFetchNextPageError ? (
                            <p role="alert" className="text-center text-xs leading-5 text-error">
                                {toBookingErrorMessage(error)}
                            </p>
                        ) : null}

                        {hasNextPage ? (
                            <Button
                                type="button"
                                variant="soft"
                                loading={isFetchingNextPage}
                                onClick={() => fetchNextPage()}
                            >
                                {isFetchNextPageError
                                    ? 'تلاش مجدد برای بارگذاری بیشتر'
                                    : 'بارگذاری رزروهای بیشتر'}
                            </Button>
                        ) : null}
                    </div>
                </>
            )}

            <div className="mt-2">
                <BookingsSupportCard />
            </div>
        </div>
    );
}
