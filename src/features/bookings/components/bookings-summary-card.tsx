import { MaskedIcon } from '@/components/ui/masked-icon';

import { formatPersianNumber } from '../bookings.logic';
import type { IReservationCounts } from '../bookings.models';

type TBookingsSummaryCardProps = {
    counts: IReservationCounts;
};

type TSummaryTile = {
    id: string;
    label: string;
    value: number;
    valueClassName: string;
};

/** Tinted history panel: totals for the currently selected window. */
export function BookingsSummaryCard({ counts }: TBookingsSummaryCardProps) {
    const tiles: TSummaryTile[] = [
        {
            id: 'active',
            label: 'سانس فعال',
            value: counts.active,
            valueClassName: 'text-secondary',
        },
        {
            id: 'completed',
            label: 'تکمیل شده',
            value: counts.completed,
            valueClassName: 'text-primary',
        },
        {
            id: 'cancelled',
            label: 'سانس‌های لغو شده',
            value: counts.cancelled,
            valueClassName: 'text-error',
        },
    ];

    return (
        <section
            aria-labelledby="bookings-summary-title"
            className="rounded-2xl bg-surface-muted p-3.5"
        >
            <div className="flex items-start justify-between gap-2.5">
                <span className="flex size-9 shrink-0 items-center justify-center self-center rounded-lg bg-primary-fixed">
                    <MaskedIcon
                        src="/assets/icons/clock.svg"
                        className="size-[18px] text-primary"
                    />
                </span>

                <div className="min-w-0 flex-1 text-start">
                    <h2
                        id="bookings-summary-title"
                        className="text-sm leading-6 font-bold text-foreground"
                    >
                        تاریخچه و پیگیری سانس‌ها
                    </h2>
                    <p className="mt-0.5 text-[11px] leading-4 text-foreground-muted">
                        مدیریت سانس‌های ورزشی و تمدید سریع
                    </p>
                </div>

                <span className="shrink-0 rounded-full bg-surface-sunken px-2.5 py-1.5 text-xs leading-4 font-bold text-primary">
                    مجموع: {formatPersianNumber(counts.total)} رزرو
                </span>
            </div>

            <div className="mt-3.5 grid grid-cols-3 gap-2.5">
                {tiles.map((tile) => (
                    <div
                        key={tile.id}
                        className="flex flex-col items-center gap-0.5 rounded-xl bg-surface-card px-2 py-2.5 text-center"
                    >
                        <span className="text-[11px] leading-4 text-foreground-muted">
                            {tile.label}
                        </span>
                        <span className={`text-lg leading-6 font-bold ${tile.valueClassName}`}>
                            {formatPersianNumber(tile.value)} سانس
                        </span>
                    </div>
                ))}
            </div>
        </section>
    );
}
