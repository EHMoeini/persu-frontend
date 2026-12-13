'use client';

import Link from 'next/link';

import { Card } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/link-button';
import { MaskedIcon } from '@/components/ui/masked-icon';

import { formatReservationDate, formatToman, reservationStatusLabel } from '../bookings.logic';
import type { IReservation } from '../bookings.models';

import { ReservationStatusPill } from './reservation-status-pill';
import { ReservationThumbnail } from './reservation-thumbnail';
import { ResumePaymentButton } from './resume-payment-button';

/** One row of the history list; the whole card opens the reservation details. */
export function ReservationCard({ reservation }: { reservation: IReservation }) {
    const detailHref = `/bookings/${reservation.id}`;
    const rebookHref = `${detailHref}/rebook`;

    return (
        <article className="relative">
            <Card className="relative flex flex-col gap-2.5 p-3.5" radiusClassName="rounded-2xl">
                <Link
                    href={detailHref}
                    prefetch={false}
                    aria-label={`مشاهده جزئیات رزرو ${reservation.facilityName}`}
                    className="absolute inset-0 z-0 rounded-2xl transition-colors hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                />

                <div className="pointer-events-none relative z-10 flex gap-3">
                    <ReservationThumbnail reservation={reservation} />

                    <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex min-w-0 items-center justify-between gap-1.5">
                            <h2 className="min-w-0 truncate text-xs leading-4 font-bold text-foreground">
                                {reservation.facilityName}
                            </h2>
                            <ReservationStatusPill
                                status={reservation.status}
                                label={reservationStatusLabel(reservation.status)}
                            />
                        </div>

                        <p className="mt-2 flex min-w-0 items-center gap-1 text-[11px] leading-4 text-foreground-muted">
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

                <div aria-hidden className="relative z-10 h-px bg-surface-muted" />

                <div className="pointer-events-none relative z-10 flex items-center justify-between gap-3">
                    <div className="flex flex-col items-start">
                        <span className="text-[11px] leading-4 text-foreground-muted">
                            مبلغ رزرو:
                        </span>
                        <span className="text-sm leading-5 font-bold text-foreground">
                            {formatToman(reservation.price)} تومان
                        </span>
                    </div>

                    <span className="pointer-events-auto">
                        {reservation.status === 'pending_payment' ? (
                            <ResumePaymentButton
                                reservationId={reservation.id}
                                variant="soft"
                                size="card"
                            >
                                تکمیل پرداخت
                            </ResumePaymentButton>
                        ) : reservation.status === 'confirmed' ? (
                            <LinkButton
                                href={detailHref}
                                prefetch={false}
                                variant="soft"
                                size="card"
                            >
                                مشاهده جزئیات
                            </LinkButton>
                        ) : (
                            <LinkButton
                                href={rebookHref}
                                prefetch={false}
                                variant="soft"
                                size="card"
                                leadingIcon={
                                    <MaskedIcon
                                        src="/assets/icons/bookings/refresh.svg"
                                        className="size-3.5"
                                    />
                                }
                            >
                                رزرو مجدد
                            </LinkButton>
                        )}
                    </span>
                </div>
            </Card>
        </article>
    );
}
