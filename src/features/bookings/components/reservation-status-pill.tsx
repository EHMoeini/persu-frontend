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

const PILL_STYLE_BY_STATUS: Record<
    TReservationStatus,
    { containerClassName: string; dotClassName?: string; iconSrc?: string; iconClassName?: string }
> = {
    confirmed: {
        containerClassName: 'bg-tangerine-light text-secondary',
        dotClassName: 'bg-secondary',
    },
    pending_payment: {
        containerClassName: 'bg-tangerine-light text-warning',
        dotClassName: 'bg-warning',
    },
    completed: {
        containerClassName: 'bg-surface-high text-tertiary',
        iconSrc: '/assets/icons/bookings/check.svg',
        iconClassName: 'size-3 text-tertiary',
    },
    cancelled: {
        containerClassName: 'bg-error-tint text-error',
        iconSrc: '/assets/icons/bookings/close.svg',
        iconClassName: 'size-3 text-error',
    },
    expired: {
        containerClassName: 'bg-error-tint text-error',
        iconSrc: '/assets/icons/bookings/close.svg',
        iconClassName: 'size-3 text-error',
    },
};

/** Small state badge on a reservation card or detail view. */
export function ReservationStatusPill({ status, label }: TReservationStatusPillProps) {
    const text = label ?? reservationStatusLabel(status);
    const style = PILL_STYLE_BY_STATUS[status];

    return (
        <span className={`${PILL_CLASS_NAME} ${style.containerClassName}`}>
            {style.dotClassName ? (
                <span
                    aria-hidden
                    className={`size-1.5 shrink-0 rounded-full ${style.dotClassName}`}
                />
            ) : style.iconSrc ? (
                <MaskedIcon src={style.iconSrc} className={style.iconClassName} />
            ) : null}
            {text}
        </span>
    );
}
