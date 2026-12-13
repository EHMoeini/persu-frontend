import { Card } from '@/components/ui/card';
import { MaskedIcon } from '@/components/ui/masked-icon';

import {
    formatPersianNumber,
    formatReservationDate,
    formatShortReservationId,
    formatToman,
    paymentStatusLabel,
} from '../bookings.logic';
import type { IReservation } from '../bookings.models';

import { ReservationStatusPill } from './reservation-status-pill';
import { ReservationThumbnail } from './reservation-thumbnail';

type TDetailRowProps = {
    label: string;
    value: string;
    /** Reservation identifiers read left-to-right. */
    ltr?: boolean;
    strong?: boolean;
};

function DetailRow({ label, value, ltr, strong }: TDetailRowProps) {
    return (
        <div className="flex items-center justify-between gap-3">
            <dt className="shrink-0 text-foreground-muted">{label}</dt>
            <dd
                dir={ltr ? 'ltr' : undefined}
                className={`min-w-0 truncate ${strong ? 'font-bold text-foreground' : 'text-foreground'}`}
            >
                {value}
            </dd>
        </div>
    );
}

/** Read-only booking summary used by the detail screen. */
export function ReservationDetails({ reservation }: { reservation: IReservation }) {
    return (
        <Card className="flex flex-col gap-3 p-4" radiusClassName="rounded-2xl">
            <div className="flex gap-3">
                <ReservationThumbnail reservation={reservation} />

                <div className="flex min-w-0 flex-1 flex-col items-start">
                    <ReservationStatusPill status={reservation.status} />

                    <h2 className="mt-2 text-sm leading-5 font-bold text-foreground">
                        {reservation.facilityName}
                    </h2>

                    <p className="mt-1.5 flex min-w-0 items-center gap-1 text-[11px] leading-4 text-foreground-muted">
                        <MaskedIcon
                            src={reservation.sportIcon}
                            className={`${reservation.sportIconClassName} shrink-0 text-tertiary`}
                        />
                        <span className="min-w-0 truncate">{reservation.subtitle}</span>
                    </p>

                    <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] leading-4">
                        <span className="flex items-center gap-1 text-tertiary">
                            <MaskedIcon
                                src="/assets/icons/landing/nav-bookings.svg"
                                className="h-[13px] w-[11.7px] text-tertiary"
                            />
                            {formatReservationDate(reservation.date)}
                        </span>

                        <span aria-hidden className="text-outline-muted">
                            •
                        </span>

                        <span className="flex items-center gap-1 text-foreground">
                            <MaskedIcon
                                src="/assets/icons/clock.svg"
                                className="size-3 text-foreground-muted"
                            />
                            {reservation.timeLabel}
                        </span>
                    </p>
                </div>
            </div>

            <dl className="flex flex-col gap-2 border-t border-surface-muted pt-3 text-xs leading-5">
                <DetailRow
                    label="شناسه رزرو"
                    value={formatShortReservationId(reservation.id)}
                    ltr
                />
                <DetailRow label="تاریخ" value={formatReservationDate(reservation.date)} />
                <DetailRow label="ساعت" value={reservation.timeLabel} />
                <DetailRow
                    label="تعداد سانس"
                    value={`${formatPersianNumber(reservation.sessions)} سانس`}
                />
                <DetailRow
                    label="تعداد نفرات"
                    value={`${formatPersianNumber(reservation.players)} نفر`}
                />
                {reservation.paymentStatus ? (
                    <DetailRow
                        label="وضعیت پرداخت"
                        value={paymentStatusLabel(reservation.paymentStatus)}
                    />
                ) : null}
                {reservation.cancellationReason ? (
                    <DetailRow label="علت لغو" value={reservation.cancellationReason} />
                ) : null}
                <DetailRow
                    label="مبلغ کل"
                    value={`${formatToman(reservation.price)} تومان`}
                    strong
                />
            </dl>
        </Card>
    );
}
