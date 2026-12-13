'use client';

import { useState } from 'react';

import { useBookingsAuthGuard } from '../bookings.hook';
import {
    countReservations,
    DEFAULT_RESERVATION_RANGE,
    filterReservations,
    mapReservation,
} from '../bookings.logic';
import type { TReservationRange } from '../bookings.models';
import { useReservations } from '../bookings.query';

import { BookingsEmptyState } from './bookings-empty-state';
import { BookingsRangeFilter } from './bookings-range-filter';
import { BookingsErrorState, BookingsLoadingState, toBookingErrorMessage } from './bookings-state';
import { BookingsSummaryCard } from './bookings-summary-card';
import { BookingsSupportCard } from './bookings-support-card';
import { ReservationCard } from './reservation-card';

/** The «رزروهای من» screen: history summary, date window, and reservation cards. */
export function BookingsScreen() {
    const authStatus = useBookingsAuthGuard();
    const [range, setRange] = useState<TReservationRange>(DEFAULT_RESERVATION_RANGE);
    const { data, isLoading, isError, error, refetch } = useReservations();

    const mapped = data ? data.results.map(mapReservation) : [];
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
                    </div>
                </>
            )}

            <div className="mt-2">
                <BookingsSupportCard />
            </div>
        </div>
    );
}
