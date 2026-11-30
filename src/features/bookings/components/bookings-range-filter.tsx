'use client';

import { RESERVATION_RANGE_OPTIONS } from '../bookings.logic';
import type { TReservationRange } from '../bookings.models';

type TBookingsRangeFilterProps = {
    range: TReservationRange;
    onChange: (range: TReservationRange) => void;
};

/** Segmented history window; the first option sits at the inline start (right). */
export function BookingsRangeFilter({ range, onChange }: TBookingsRangeFilterProps) {
    return (
        <div
            role="group"
            aria-label="بازه زمانی رزروها"
            className="grid grid-cols-4 gap-1 rounded-2xl bg-surface-high p-1"
        >
            {RESERVATION_RANGE_OPTIONS.map((option) => {
                const active = option.id === range;

                return (
                    <button
                        key={option.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange(option.id)}
                        className={`rounded-xl py-2 text-xs leading-4 font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                            active
                                ? 'bg-primary text-on-accent shadow-input'
                                : 'text-foreground-muted hover:bg-surface-sunken'
                        }`}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}
