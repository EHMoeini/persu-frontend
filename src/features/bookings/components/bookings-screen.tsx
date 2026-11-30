'use client';

import { useState } from 'react';

import {
    countReservations,
    DEFAULT_RESERVATION_RANGE,
    filterReservations,
    RESERVATIONS_MOCK,
} from '../bookings.logic';
import type { TReservationRange } from '../bookings.models';

import { BookingsEmptyState } from './bookings-empty-state';
import { BookingsRangeFilter } from './bookings-range-filter';
import { BookingsSummaryCard } from './bookings-summary-card';
import { BookingsSupportCard } from './bookings-support-card';
import { ReservationCard } from './reservation-card';

/** The «رزروهای من» screen: history summary, date window, and reservation cards. */
export function BookingsScreen() {
    const [range, setRange] = useState<TReservationRange>(DEFAULT_RESERVATION_RANGE);

    const reservations = filterReservations(RESERVATIONS_MOCK, range);
    const counts = countReservations(reservations);

    return (
        <div className="flex w-full flex-col gap-3.5 px-4 pt-2 pb-6">
            <h1 className="sr-only">رزروهای من</h1>

            <BookingsSummaryCard counts={counts} />

            <div className="flex flex-col gap-3.5">
                <BookingsRangeFilter range={range} onChange={setRange} />

                {reservations.length > 0 ? (
                    <div className="flex flex-col gap-3">
                        {reservations.map((reservation) => (
                            <ReservationCard key={reservation.id} reservation={reservation} />
                        ))}
                    </div>
                ) : (
                    <BookingsEmptyState />
                )}
            </div>

            <div className="mt-2">
                <BookingsSupportCard />
            </div>
        </div>
    );
}
