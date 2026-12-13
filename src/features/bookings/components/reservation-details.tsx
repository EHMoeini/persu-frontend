'use client';

import { useEffect, useRef, useState } from 'react';

import { Card } from '@/components/ui/card';
import { MaskedIcon } from '@/components/ui/masked-icon';
import { StaticImage } from '@/components/ui/static-image';
import { snackbarEvents } from '@/utils/snackbar-events.util';

import {
    formatFullJalaliDate,
    formatPersianNumber,
    formatReservationDate,
    formatReservationTrackingCode,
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

function ConfirmedReservationDetails({
    reservation,
    highlighted,
}: {
    reservation: IReservation;
    highlighted?: boolean;
}) {
    const [copied, setCopied] = useState(false);
    const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const trackingCode = formatReservationTrackingCode(reservation.id);

    useEffect(() => {
        return () => {
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        };
    }, []);

    const handleCopyTrackingCode = async () => {
        try {
            await navigator.clipboard?.writeText(trackingCode);
            setCopied(true);
            snackbarEvents.emit('کد پیگیری رزرو کپی شد.', 'success');
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
            copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
        } catch {
            snackbarEvents.emit('امکان کپی خودکار وجود ندارد.', 'error');
        }
    };

    const paymentBadgeLabel =
        reservation.paymentStatus === 'paid' || !reservation.paymentStatus
            ? 'پرداخت‌شده (موفق)'
            : paymentStatusLabel(reservation.paymentStatus);

    return (
        <div className="flex flex-col gap-4">
            <Card
                className={`flex flex-col items-center gap-3 border p-6 text-center ${
                    highlighted ? 'border-primary/30 ring-2 ring-primary/15' : 'border-outline-soft'
                }`}
                radiusClassName="rounded-2xl"
            >
                <div className="flex size-16 items-center justify-center rounded-full bg-primary-fixed">
                    <div className="flex size-12 items-center justify-center rounded-full bg-primary drop-shadow-subtle">
                        <MaskedIcon
                            src="/assets/icons/bookings/check.svg"
                            className="size-6 text-on-accent"
                        />
                    </div>
                </div>

                <h2 className="text-lg leading-7 font-extrabold text-foreground">
                    رزرو شما با موفقیت ثبت شد!
                </h2>
                <p className="max-w-xs text-xs leading-5 text-foreground-muted">
                    سانس شما آماده است. اطلاعات زیر را برای ورود به مجموعه همراه داشته باشید.
                </p>
            </Card>

            <Card className="border border-outline-soft p-4" radiusClassName="rounded-2xl">
                <div className="flex items-center gap-4">
                    <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed/60 px-2.5 py-1 text-xs leading-4 font-semibold text-foreground">
                            <MaskedIcon
                                src={reservation.sportIcon}
                                className={`${reservation.sportIconClassName} shrink-0 text-primary`}
                            />
                            <span>{reservation.sportLabel}</span>
                        </span>

                        <h3 className="text-base leading-6 font-bold text-foreground">
                            {reservation.facilityName}
                        </h3>

                        <p className="flex min-w-0 items-center gap-1 text-xs leading-4 text-foreground-muted">
                            <MaskedIcon
                                src="/assets/icons/search/pin.svg"
                                className="h-3 w-[9.5px] shrink-0 text-foreground-muted"
                            />
                            <span className="truncate">
                                {reservation.facilityCity || reservation.subtitle}
                            </span>
                        </p>
                    </div>

                    <div className="size-24 shrink-0 overflow-hidden rounded-xl bg-surface-muted">
                        {reservation.image ? (
                            <StaticImage
                                src={reservation.image}
                                alt={reservation.imageAlt}
                                className="block size-full object-cover"
                            />
                        ) : (
                            <div className="flex size-full items-center justify-center">
                                <MaskedIcon
                                    src={reservation.sportIcon}
                                    className="size-7 text-primary/60"
                                />
                            </div>
                        )}
                    </div>
                </div>
            </Card>

            <Card
                className="flex flex-col gap-4 border border-outline-soft p-5"
                radiusClassName="rounded-2xl"
            >
                <div className="flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-base leading-6 font-bold text-foreground">
                        <MaskedIcon
                            src="/assets/icons/landing/nav-bookings.svg"
                            className="h-4.5 w-4 text-primary"
                        />
                        <span>خلاصه اطلاعات رزرو</span>
                    </h3>

                    <span className="rounded-full bg-primary-fixed/60 px-2.5 py-1 text-xs leading-4 font-medium text-foreground">
                        قطعی‌شده
                    </span>
                </div>

                <dl className="flex flex-col">
                    <div className="flex items-center justify-between gap-3 py-3">
                        <dt className="flex shrink-0 items-center gap-2 text-xs leading-5 text-foreground-muted">
                            <MaskedIcon
                                src="/assets/icons/facility/calendar.svg"
                                className="h-4 w-3.5 shrink-0 text-primary"
                            />
                            <span>تاریخ و ساعت</span>
                        </dt>
                        <dd className="text-end text-xs leading-5 font-semibold text-foreground">
                            {formatFullJalaliDate(reservation.date)} • {reservation.timeLabel}
                        </dd>
                    </div>

                    <div className="grid grid-cols-2 gap-4 border-t border-outline-soft py-3">
                        <div className="flex flex-col gap-1">
                            <dt className="flex items-center gap-1.5 text-xs leading-4 text-foreground-muted">
                                <MaskedIcon
                                    src="/assets/icons/clock.svg"
                                    className="size-3.5 shrink-0 text-foreground-muted"
                                />
                                <span>مدت سانس</span>
                            </dt>
                            <dd className="text-sm leading-5 font-semibold text-foreground">
                                {formatPersianNumber(reservation.sessions * 60)} دقیقه
                            </dd>
                        </div>

                        <div className="flex flex-col gap-1 border-s border-outline-soft ps-4">
                            <dt className="flex items-center gap-1.5 text-xs leading-4 text-foreground-muted">
                                <MaskedIcon
                                    src="/assets/icons/profile/teammates.svg"
                                    className="h-3 w-4 shrink-0 text-primary"
                                />
                                <span>تعداد نفرات</span>
                            </dt>
                            <dd className="text-sm leading-5 font-semibold text-foreground">
                                {formatPersianNumber(reservation.players)} نفر
                            </dd>
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-outline-soft py-3">
                        <dt className="flex items-center gap-2 text-xs leading-5 text-foreground-muted">
                            <MaskedIcon
                                src="/assets/icons/id-card.svg"
                                className="size-4 shrink-0 text-foreground-muted"
                            />
                            <span>کد پیگیری رزرو</span>
                        </dt>
                        <dd>
                            <button
                                type="button"
                                onClick={handleCopyTrackingCode}
                                aria-label={`کپی کد پیگیری ${trackingCode}`}
                                className="flex items-center gap-1.5 rounded-lg bg-primary-fixed/60 px-2.5 py-1 text-xs leading-5 font-bold text-primary transition-colors hover:bg-primary-fixed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                            >
                                {copied ? (
                                    <MaskedIcon
                                        src="/assets/icons/bookings/check.svg"
                                        className="size-3.5 text-tertiary"
                                    />
                                ) : null}
                                <span dir={copied ? 'rtl' : 'ltr'}>
                                    {copied ? 'کپی شد' : trackingCode}
                                </span>
                            </button>
                        </dd>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-outline-soft py-3">
                        <dt className="flex items-center gap-2 text-xs leading-5 text-foreground-muted">
                            <MaskedIcon
                                src="/assets/icons/profile/wallet.svg"
                                className="size-4 shrink-0 text-primary"
                            />
                            <span>مبلغ پرداخت‌شده</span>
                        </dt>
                        <dd className="text-sm leading-6 font-bold text-foreground">
                            {formatToman(reservation.price)} تومان
                        </dd>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-outline-soft pt-3">
                        <dt className="flex items-center gap-2 text-xs leading-5 text-foreground-muted">
                            <MaskedIcon
                                src="/assets/icons/facility/check-circle.svg"
                                className="size-4 shrink-0 text-tertiary"
                            />
                            <span>وضعیت پرداخت</span>
                        </dt>
                        <dd className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed/50 px-2.5 py-1 text-xs leading-4 font-semibold text-tertiary">
                            <span
                                aria-hidden
                                className="size-1.5 shrink-0 rounded-full bg-tertiary"
                            />
                            <span>{paymentBadgeLabel}</span>
                        </dd>
                    </div>
                </dl>
            </Card>
        </div>
    );
}

/** Read-only booking summary (or final confirmation receipt when confirmed). */
export function ReservationDetails({
    reservation,
    highlighted,
}: {
    reservation: IReservation;
    highlighted?: boolean;
}) {
    if (reservation.status === 'confirmed') {
        return <ConfirmedReservationDetails reservation={reservation} highlighted={highlighted} />;
    }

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
