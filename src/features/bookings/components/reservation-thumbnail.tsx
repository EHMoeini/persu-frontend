import { StaticImage } from '@/components/ui/static-image';

import type { IReservation } from '../bookings.models';

type TReservationThumbnailProps = {
    reservation: IReservation;
    className?: string;
};

/** Square cover with the sport pill anchored to its bottom-right (RTL start). */
export function ReservationThumbnail({
    reservation,
    className = 'size-20',
}: TReservationThumbnailProps) {
    return (
        <div
            className={`relative shrink-0 overflow-hidden rounded-xl bg-surface-high ${className}`}
        >
            {reservation.image ? (
                <StaticImage
                    src={reservation.image}
                    alt={reservation.imageAlt}
                    className="block size-full object-cover"
                />
            ) : null}

            <span
                className={`absolute start-1 bottom-1 rounded-lg px-2 py-0.5 text-[10px] leading-[13.5px] font-bold text-on-accent ${reservation.sportTagClassName}`}
            >
                {reservation.sportLabel}
            </span>
        </div>
    );
}
