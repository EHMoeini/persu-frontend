import { MaskedIcon } from '@/components/ui/masked-icon';

import { reservationStatusLabel } from '../bookings.logic';
import type { TReservationStatus } from '../bookings.models';

type TReservationStatusPillProps = {
    status: TReservationStatus;
    /** Overrides the default label for the status. */
    label?: string;
};

const PILL_CLASS_NAME =
    'flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] leading-[13.5px] font-bold';

/** Small state badge on a reservation card: reserved, completed, or cancelled. */
export function ReservationStatusPill({ status, label }: TReservationStatusPillProps) {
    const text = label ?? reservationStatusLabel(status);

    if (status === 'active') {
        return (
            <span className={`${PILL_CLASS_NAME} bg-tangerine-light text-secondary`}>
                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-secondary" />
                {text}
            </span>
        );
    }

    if (status === 'completed') {
        return (
            <span className={`${PILL_CLASS_NAME} bg-surface-high text-tertiary`}>
                <MaskedIcon
                    src="/assets/icons/bookings/check.svg"
                    className="size-3 text-tertiary"
                />
                {text}
            </span>
        );
    }

    return (
        <span className={`${PILL_CLASS_NAME} bg-error-tint text-error`}>
            <MaskedIcon src="/assets/icons/bookings/close.svg" className="size-3 text-error" />
            {text}
        </span>
    );
}
