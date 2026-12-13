'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/link-button';
import { MaskedIcon } from '@/components/ui/masked-icon';
import { snackbarEvents } from '@/utils/snackbar-events.util';

import { useBookingsAuthGuard, useVerifyPayment } from '../bookings.hook';
import {
    formatToman,
    mapReservation,
    paymentStatusLabel,
    reservationStatusLabel,
} from '../bookings.logic';
import type { TPaymentStatus, TReservationStatus } from '../bookings.models';
import { usePayment, useReservation } from '../bookings.query';

import { BookingsErrorState, BookingsLoadingState, toBookingErrorMessage } from './bookings-state';
import { ReservationStatusPill } from './reservation-status-pill';
import { ResumePaymentButton } from './resume-payment-button';

const PILL_STATUS_FOR_PAYMENT: Record<TPaymentStatus, TReservationStatus> = {
    initiated: 'pending_payment',
    paid: 'completed',
    failed: 'cancelled',
    cancelled: 'cancelled',
    expired: 'expired',
};

/** Live payment status & verification view for `/bookings/[id]/payment`. */
export function PaymentScreen({ id }: { id: string }) {
    const authStatus = useBookingsAuthGuard();
    const {
        data: reservationWire,
        isLoading: isLoadingReservation,
        isError: isReservationError,
        error: reservationError,
        refetch: refetchReservation,
    } = useReservation(id);

    const reservation = reservationWire ? mapReservation(reservationWire) : undefined;
    const paymentId = reservation?.paymentId ?? '';

    const { data: payment, isLoading: isLoadingPayment } = usePayment(paymentId);
    const { mutate: verify, isPending: isVerifying } = useVerifyPayment(paymentId, id);

    const showLoading =
        authStatus !== 'authenticated' ||
        isLoadingReservation ||
        (Boolean(paymentId) && isLoadingPayment);

    if (showLoading) {
        return (
            <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
                <BookingsLoadingState />
            </main>
        );
    }

    if (isReservationError || !reservation) {
        return (
            <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
                <BookingsErrorState
                    message={
                        reservationError
                            ? toBookingErrorMessage(reservationError)
                            : 'رزرو مورد نظر پیدا نشد.'
                    }
                    onRetry={() => refetchReservation()}
                />
            </main>
        );
    }

    const isPaid = payment?.status === 'paid' || reservation.status === 'confirmed';
    const canResume = reservation.status === 'pending_payment';
    const pillStatus = payment ? PILL_STATUS_FOR_PAYMENT[payment.status] : reservation.status;
    const pillLabel = payment
        ? paymentStatusLabel(payment.status)
        : reservationStatusLabel(reservation.status);

    const handleVerify = () => {
        if (!paymentId) return;
        verify(undefined, {
            onSuccess: (response) => {
                snackbarEvents.emit(
                    `وضعیت پرداخت: ${paymentStatusLabel(response.payment.status)}`,
                    response.payment.status === 'paid' ? 'success' : 'info',
                );
            },
            onError: (err) => {
                snackbarEvents.emit(toBookingErrorMessage(err), 'error');
            },
        });
    };

    return (
        <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
            <Card className="flex flex-col gap-3 p-4" radiusClassName="rounded-2xl">
                <div className="flex items-center justify-between gap-3">
                    <h2 className="text-sm leading-5 font-bold text-foreground">
                        {reservation.facilityName}
                    </h2>
                    <ReservationStatusPill status={pillStatus} label={pillLabel} />
                </div>

                {isPaid ? (
                    <div className="flex items-center gap-2 rounded-xl bg-surface-high p-3 text-xs leading-5 font-medium text-tertiary">
                        <MaskedIcon
                            src="/assets/icons/bookings/check.svg"
                            className="size-4 text-tertiary"
                        />
                        <span>پرداخت با موفقیت تأیید و رزرو شما نهایی شده است.</span>
                    </div>
                ) : null}

                <dl className="flex flex-col gap-2 border-t border-surface-muted pt-3 text-xs leading-5">
                    <div className="flex items-center justify-between gap-3">
                        <dt className="text-foreground-muted">مبلغ</dt>
                        <dd className="font-bold text-foreground">
                            {formatToman(payment?.amount ?? reservation.price)} تومان
                        </dd>
                    </div>
                    {payment?.authority ? (
                        <div className="flex items-center justify-between gap-3">
                            <dt className="text-foreground-muted">شناسه درگاه</dt>
                            <dd dir="ltr" className="min-w-0 truncate text-foreground">
                                {payment.authority}
                            </dd>
                        </div>
                    ) : null}
                    {payment?.reference ? (
                        <div className="flex items-center justify-between gap-3">
                            <dt className="text-foreground-muted">کد رهگیری</dt>
                            <dd dir="ltr" className="min-w-0 truncate text-foreground">
                                {payment.reference}
                            </dd>
                        </div>
                    ) : null}
                </dl>
            </Card>

            <div className="mt-auto flex flex-col gap-2">
                {canResume ? (
                    <ResumePaymentButton reservationId={reservation.id}>
                        ورود به درگاه پرداخت
                    </ResumePaymentButton>
                ) : null}

                {paymentId ? (
                    <Button
                        type="button"
                        variant="soft"
                        loading={isVerifying}
                        onClick={handleVerify}
                    >
                        بررسی مجدد وضعیت پرداخت
                    </Button>
                ) : null}

                <LinkButton href={`/bookings/${reservation.id}`} prefetch={false} variant="soft">
                    بازگشت به جزئیات رزرو
                </LinkButton>
            </div>
        </main>
    );
}
