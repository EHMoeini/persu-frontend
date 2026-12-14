'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/link-button';
import { MaskedIcon } from '@/components/ui/masked-icon';
import { isMockId } from '@/utils/mock-reservations.util';
import { snackbarEvents } from '@/utils/snackbar-events.util';

import {
    useBookingsAuthGuard,
    useSubmitMockPaymentOutcome,
    useVerifyPayment,
} from '../bookings.hook';
import {
    formatFullJalaliDate,
    formatPersianNumber,
    formatReservationTrackingCode,
    formatToman,
    mapReservation,
    parsePaymentReturnParams,
    paymentStatusLabel,
    reservationStatusLabel,
} from '../bookings.logic';
import type {
    IPaymentCallbackResponse,
    TPaymentStatus,
    TReservationStatus,
} from '../bookings.models';
import { usePayment, useReservation } from '../bookings.query';

import { BookingsErrorState, BookingsLoadingState, toBookingErrorMessage } from './bookings-state';
import { ReservationStatusPill } from './reservation-status-pill';
import { ReservationThumbnail } from './reservation-thumbnail';
import { ResumePaymentButton } from './resume-payment-button';

type TPaymentFlowState = 'checkout' | 'processing' | 'success' | 'failed';

const PROCESSING_DELAY_MS = 1100;
const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';

const PILL_STATUS_FOR_PAYMENT: Record<TPaymentStatus, TReservationStatus> = {
    initiated: 'pending_payment',
    paid: 'completed',
    failed: 'cancelled',
    cancelled: 'cancelled',
    expired: 'expired',
};

/** 4-state payment gateway checkout, callback verification, and result view for `/bookings/[id]/payment`. */
export function PaymentScreen({ id }: { id: string }) {
    const searchParams = useSearchParams();
    const authStatus = useBookingsAuthGuard();
    const returnParams = parsePaymentReturnParams(searchParams);

    const {
        data: reservationWire,
        isLoading: isLoadingReservation,
        isError: isReservationError,
        error: reservationError,
        refetch: refetchReservation,
    } = useReservation(id);

    const reservation = reservationWire ? mapReservation(reservationWire) : undefined;
    const paymentId = returnParams.paymentId || reservation?.paymentId || '';

    const { data: payment, isLoading: isLoadingPayment } = usePayment(paymentId);
    const { mutate: verify, isPending: isVerifying } = useVerifyPayment(paymentId, id);
    const { mutate: submitMockOutcome, isPending: isSubmittingOutcome } =
        useSubmitMockPaymentOutcome(id);

    const [flowOverride, setFlowOverride] = useState<TPaymentFlowState | null>(null);
    const [latestCallback, setLatestCallback] = useState<IPaymentCallbackResponse | null>(null);
    const [verifyError, setVerifyError] = useState<string | null>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const verifiedPaymentRef = useRef<string | null>(null);

    const showLoading =
        authStatus !== 'authenticated' ||
        isLoadingReservation ||
        (Boolean(paymentId) && isLoadingPayment);

    const activeReservationWire = latestCallback?.reservation ?? reservationWire;
    const activeReservation = activeReservationWire
        ? mapReservation(activeReservationWire)
        : undefined;
    const activePayment = latestCallback?.payment ?? payment;
    const isAlreadyPaid =
        activePayment?.status === 'paid' || activeReservation?.status === 'confirmed';
    const isClosedUnpaid =
        activeReservation?.status === 'cancelled' ||
        activeReservation?.status === 'expired' ||
        activeReservation?.status === 'completed';
    const isTerminalPayment =
        activePayment?.status === 'cancelled' || activePayment?.status === 'expired';

    const shouldAutoVerify =
        !USE_MOCKS &&
        !showLoading &&
        !isReservationError &&
        Boolean(activeReservationWire) &&
        returnParams.isGatewayReturn &&
        !isAlreadyPaid &&
        !isClosedUnpaid &&
        !isTerminalPayment &&
        Boolean(paymentId) &&
        flowOverride === null;

    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    useEffect(() => {
        if (!shouldAutoVerify || verifiedPaymentRef.current === paymentId) return;
        verifiedPaymentRef.current = paymentId;

        verify(paymentId, {
            onSuccess: (response) => {
                setLatestCallback(response);
                setVerifyError(null);

                if (
                    response.payment.status === 'paid' ||
                    response.reservation.status === 'confirmed'
                ) {
                    setFlowOverride('success');
                    return;
                }

                if (
                    response.payment.status === 'failed' ||
                    response.payment.status === 'cancelled' ||
                    response.payment.status === 'expired' ||
                    returnParams.isFailureStatus
                ) {
                    setFlowOverride('failed');
                    return;
                }

                setFlowOverride('checkout');
            },
            onError: (err) => {
                const message = toBookingErrorMessage(err);
                setVerifyError(message);
                snackbarEvents.emit(message, 'error');
                setFlowOverride('failed');
            },
        });
    }, [shouldAutoVerify, paymentId, verify, returnParams.isFailureStatus]);

    if (showLoading) {
        return (
            <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
                <BookingsLoadingState />
            </main>
        );
    }

    if (isReservationError || !activeReservation || !activeReservationWire) {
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

    const effectiveFlow: TPaymentFlowState =
        flowOverride ??
        (isAlreadyPaid
            ? 'success'
            : !USE_MOCKS && returnParams.isGatewayReturn && (isClosedUnpaid || isTerminalPayment)
              ? 'failed'
              : shouldAutoVerify
                ? 'processing'
                : !USE_MOCKS && returnParams.isGatewayReturn && returnParams.isFailureStatus
                  ? 'failed'
                  : 'checkout');

    const amount = activePayment?.amount ?? activeReservation.price;
    const transactionRef =
        activePayment?.reference ||
        activePayment?.authority ||
        returnParams.authority ||
        formatReservationTrackingCode(activeReservation.id);
    const isLiveReservation = !isMockId(id);

    const handleSimulatedOutcome = (outcome: 'success' | 'failed') => {
        if (!USE_MOCKS || effectiveFlow === 'processing' || isSubmittingOutcome) return;

        setFlowOverride('processing');

        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
            submitMockOutcome(
                {
                    outcome,
                    reservation: activeReservationWire,
                    payment: activePayment,
                },
                {
                    onSuccess: (response) => {
                        setLatestCallback(response);
                        setFlowOverride(outcome === 'success' ? 'success' : 'failed');
                    },
                    onError: (err) => {
                        snackbarEvents.emit(toBookingErrorMessage(err), 'error');
                        setFlowOverride('checkout');
                    },
                },
            );
        }, PROCESSING_DELAY_MS);
    };

    const handleVerifyLive = () => {
        if (!paymentId || isVerifying) return;
        setVerifyError(null);
        setFlowOverride('processing');

        verify(paymentId, {
            onSuccess: (response) => {
                setLatestCallback(response);
                snackbarEvents.emit(
                    `وضعیت پرداخت: ${paymentStatusLabel(response.payment.status)}`,
                    response.payment.status === 'paid' ? 'success' : 'info',
                );
                if (
                    response.payment.status === 'paid' ||
                    response.reservation.status === 'confirmed'
                ) {
                    setFlowOverride('success');
                } else if (
                    response.payment.status === 'failed' ||
                    response.payment.status === 'cancelled' ||
                    response.payment.status === 'expired'
                ) {
                    setFlowOverride('failed');
                } else {
                    setFlowOverride('checkout');
                }
            },
            onError: (err) => {
                const message = toBookingErrorMessage(err);
                setVerifyError(message);
                snackbarEvents.emit(message, 'error');
                setFlowOverride('failed');
            },
        });
    };

    if (effectiveFlow === 'processing') {
        return (
            <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-8">
                <Card
                    className="flex w-full flex-col items-center border border-outline-soft p-6 text-center"
                    radiusClassName="rounded-2xl"
                >
                    <div
                        aria-hidden
                        className="relative mb-5 flex size-28 items-center justify-center"
                    >
                        <span className="absolute inset-0 rounded-full bg-primary-fixed/50" />
                        <span className="absolute inset-2 rounded-full border-4 border-primary-fixed" />
                        <span className="absolute inset-2 animate-spin rounded-full border-4 border-transparent border-t-primary motion-reduce:animate-none" />
                        <span className="relative flex size-16 items-center justify-center rounded-full bg-primary-fixed/80">
                            <MaskedIcon
                                src="/assets/icons/landing/feature-shield.svg"
                                className="h-8 w-7 text-primary"
                            />
                        </span>
                    </div>

                    <h2 className="text-lg leading-7 font-bold text-foreground">
                        در حال پردازش پرداخت...
                    </h2>
                    <p className="mt-2 max-w-xs text-xs leading-6 text-foreground-muted">
                        لطفاً چند لحظه صبر کنید؛ در حال تایید تراکنش و ثبت نهایی سانس شما هستیم.
                    </p>

                    <div className="mt-6 flex w-full items-center justify-between gap-3 rounded-full border border-outline-soft bg-surface-muted px-4 py-3">
                        <span className="flex min-w-0 items-center gap-2">
                            <span aria-hidden className="size-2 shrink-0 rounded-full bg-primary" />
                            <span className="truncate text-xs leading-4 font-medium text-foreground">
                                {activeReservation.facilityName}
                            </span>
                        </span>
                        <span aria-hidden className="h-4 w-px shrink-0 bg-outline-muted/60" />
                        <span className="shrink-0 text-xs leading-4 font-bold text-primary">
                            {formatToman(amount)} تومان
                        </span>
                    </div>
                </Card>

                <p className="flex items-center gap-2 text-xs leading-4 text-foreground-muted">
                    <MaskedIcon src="/assets/icons/lock.svg" className="h-3.5 w-2.5 text-primary" />
                    <span>اتصال امن بانکی</span>
                </p>
            </main>
        );
    }

    if (effectiveFlow === 'success') {
        return (
            <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-8">
                <div className="flex w-full flex-col items-center text-center">
                    <div
                        aria-hidden
                        className="relative mb-5 flex size-28 items-center justify-center"
                    >
                        <span className="absolute inset-0 rounded-full bg-primary-fixed/50" />
                        <span className="absolute inset-2 rounded-full bg-primary-fixed" />
                        <span className="relative flex size-20 items-center justify-center rounded-full border border-on-accent bg-primary-fixed shadow-action">
                            <span className="flex size-14 items-center justify-center rounded-full bg-tertiary shadow-input">
                                <MaskedIcon
                                    src="/assets/icons/bookings/check.svg"
                                    className="size-7 text-on-accent"
                                />
                            </span>
                        </span>
                    </div>

                    <h2 className="text-xl leading-8 font-extrabold text-foreground">
                        پرداخت با موفقیت انجام شد
                    </h2>
                    <p className="mt-2 max-w-xs text-xs leading-6 text-foreground-muted">
                        تراکنش شما تایید شد و رزرو شما با موفقیت ثبت گردید.
                    </p>
                </div>

                <Card
                    className="flex w-full flex-col border border-outline-soft p-5"
                    radiusClassName="rounded-2xl"
                >
                    <dl className="flex flex-col divide-y divide-surface-high text-xs leading-5">
                        <div className="flex items-center justify-between gap-3 pb-3">
                            <dt className="text-foreground-muted">مبلغ پرداخت‌شده</dt>
                            <dd className="text-sm font-bold text-foreground">
                                {formatToman(amount)} تومان
                            </dd>
                        </div>

                        <div className="flex items-center justify-between gap-3 py-3">
                            <dt className="text-foreground-muted">کد پیگیری تراکنش</dt>
                            <dd
                                dir="ltr"
                                className="max-w-[55%] truncate rounded-lg bg-primary-fixed/50 px-2.5 py-1 text-xs font-semibold text-primary"
                            >
                                {transactionRef}
                            </dd>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-3">
                            <dt className="text-foreground-muted">وضعیت</dt>
                            <dd className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed/60 px-3 py-1 text-xs font-semibold text-tertiary">
                                <span
                                    aria-hidden
                                    className="size-2 shrink-0 rounded-full bg-success"
                                />
                                <span>موفق</span>
                            </dd>
                        </div>
                    </dl>
                </Card>

                <LinkButton
                    href={`/bookings/${activeReservation.id}?confirmed=1`}
                    prefetch={false}
                    variant="primary"
                    trailingIcon={
                        <MaskedIcon
                            src="/assets/icons/arrow-continue.svg"
                            className="size-3 text-on-accent"
                        />
                    }
                >
                    مشاهده تاییدیه نهایی رزرو
                </LinkButton>
            </main>
        );
    }

    if (effectiveFlow === 'failed') {
        const failedDescription =
            verifyError ??
            (activePayment?.status === 'cancelled' || returnParams.status === 'cancelled'
                ? 'پرداخت توسط شما یا درگاه لغو شد. در صورت تمایل می‌توانید دوباره اقدام کنید.'
                : activePayment?.status === 'expired' || returnParams.status === 'expired'
                  ? 'مهلت پرداخت این رزرو به پایان رسیده است.'
                  : 'پرداخت توسط درگاه تایید نشد. در صورت کسر وجه، مبلغ حداکثر طی ۷۲ ساعت به حساب شما بازگردانده می‌شود.');

        return (
            <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-8">
                <div className="flex w-full flex-col items-center text-center">
                    <div
                        aria-hidden
                        className="relative mb-5 flex size-28 items-center justify-center"
                    >
                        <span className="absolute inset-0 rounded-full bg-error-tint/50" />
                        <span className="absolute inset-2 rounded-full bg-error-tint" />
                        <span className="relative flex size-14 items-center justify-center rounded-full bg-error shadow-action">
                            <MaskedIcon
                                src="/assets/icons/bookings/close.svg"
                                className="size-7 text-on-accent"
                            />
                        </span>
                    </div>

                    <h2 className="text-xl leading-8 font-extrabold text-foreground">
                        پرداخت ناموفق بود
                    </h2>
                    <p className="mt-2 max-w-xs text-xs leading-6 text-foreground-muted">
                        {failedDescription}
                    </p>
                </div>

                <Card
                    className="flex w-full flex-col border border-outline-soft p-5"
                    radiusClassName="rounded-2xl"
                >
                    <dl className="flex flex-col divide-y divide-surface-high text-xs leading-5">
                        <div className="flex items-center justify-between gap-3 pb-3">
                            <dt className="text-foreground-muted">مبلغ</dt>
                            <dd className="text-sm font-bold text-foreground">
                                {formatToman(amount)} تومان
                            </dd>
                        </div>

                        <div className="flex items-center justify-between gap-3 py-3">
                            <dt className="text-foreground-muted">کد پیگیری</dt>
                            <dd
                                dir="ltr"
                                className="max-w-[55%] truncate rounded-lg bg-surface-muted px-2.5 py-1 text-xs font-semibold text-foreground-muted"
                            >
                                {transactionRef}
                            </dd>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-3">
                            <dt className="text-foreground-muted">وضعیت</dt>
                            <dd className="inline-flex items-center gap-1.5 rounded-full bg-error-tint px-3 py-1 text-xs font-semibold text-error">
                                <span
                                    aria-hidden
                                    className="size-2 shrink-0 rounded-full bg-error"
                                />
                                <span>
                                    {activePayment
                                        ? paymentStatusLabel(activePayment.status)
                                        : 'ناموفق'}
                                </span>
                            </dd>
                        </div>
                    </dl>
                </Card>

                <div className="flex w-full flex-col gap-2">
                    {USE_MOCKS ? (
                        <Button
                            type="button"
                            variant="primary"
                            onClick={() => setFlowOverride('checkout')}
                        >
                            تلاش مجدد برای پرداخت
                        </Button>
                    ) : activeReservation.status === 'pending_payment' ? (
                        <>
                            <ResumePaymentButton
                                reservationId={activeReservation.id}
                                variant="primary"
                            >
                                تلاش مجدد برای پرداخت
                            </ResumePaymentButton>
                            {paymentId && !isTerminalPayment ? (
                                <Button
                                    type="button"
                                    variant="soft"
                                    loading={isVerifying}
                                    onClick={handleVerifyLive}
                                >
                                    بررسی مجدد وضعیت پرداخت
                                </Button>
                            ) : null}
                        </>
                    ) : (
                        <LinkButton
                            href={`/bookings/${activeReservation.id}/rebook`}
                            prefetch={false}
                            variant="primary"
                        >
                            رزرو مجدد
                        </LinkButton>
                    )}
                    <LinkButton
                        href={`/bookings/${activeReservation.id}`}
                        prefetch={false}
                        variant="soft"
                    >
                        بازگشت به جزئیات رزرو
                    </LinkButton>
                </div>
            </main>
        );
    }

    const pillStatus = activePayment
        ? PILL_STATUS_FOR_PAYMENT[activePayment.status]
        : activeReservation.status;
    const pillLabel = activePayment
        ? paymentStatusLabel(activePayment.status)
        : reservationStatusLabel(activeReservation.status);

    return (
        <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
            <Card
                className="flex flex-col gap-3.5 border border-outline-soft p-4"
                radiusClassName="rounded-2xl"
            >
                <div className="flex items-center gap-3">
                    <ReservationThumbnail reservation={activeReservation} className="size-16" />

                    <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                        <div className="flex w-full items-center justify-between gap-2">
                            <h2 className="truncate text-sm leading-5 font-bold text-foreground">
                                {activeReservation.facilityName}
                            </h2>
                            <ReservationStatusPill status={pillStatus} label={pillLabel} />
                        </div>
                        <p className="truncate text-[11px] leading-4 text-foreground-muted">
                            {activeReservation.facilityCity || activeReservation.subtitle}
                        </p>
                    </div>
                </div>

                <dl className="flex flex-col gap-2.5 border-t border-surface-muted pt-3 text-xs leading-5">
                    <div className="flex items-center justify-between gap-3">
                        <dt className="text-foreground-muted">تاریخ</dt>
                        <dd className="font-medium text-foreground">
                            {formatFullJalaliDate(activeReservation.date)}
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <dt className="text-foreground-muted">ساعت</dt>
                        <dd className="font-medium text-foreground">
                            {activeReservation.timeLabel}
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <dt className="text-foreground-muted">تعداد سانس</dt>
                        <dd className="font-medium text-foreground">
                            {formatPersianNumber(activeReservation.sessions)} سانس
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <dt className="text-foreground-muted">تعداد نفرات</dt>
                        <dd className="font-medium text-foreground">
                            {formatPersianNumber(activeReservation.players)} نفر
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-t border-surface-muted pt-2.5">
                        <dt className="font-bold text-foreground">مبلغ قابل پرداخت</dt>
                        <dd className="text-sm font-bold text-primary">
                            {formatToman(amount)} تومان
                        </dd>
                    </div>
                </dl>
            </Card>

            {isClosedUnpaid ? (
                <Card
                    className="flex flex-col gap-2 border border-outline-soft bg-surface-muted p-4 text-xs leading-5 text-foreground-muted"
                    radiusClassName="rounded-2xl"
                >
                    <p>
                        این رزرو در وضعیت «{reservationStatusLabel(activeReservation.status)}» قرار
                        دارد و امکان پرداخت برای آن فعال نیست.
                    </p>
                </Card>
            ) : USE_MOCKS ? (
                <Card
                    className="flex flex-col gap-3 border border-outline-soft p-4"
                    radiusClassName="rounded-2xl"
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs leading-5 font-bold text-foreground">
                            درگاه پرداخت شبیه‌سازی‌شده
                        </span>
                        <span className="rounded-full bg-primary-fixed/60 px-2.5 py-0.5 text-[10px] leading-4 font-bold text-primary">
                            محیط آزمایشی
                        </span>
                    </div>
                    <p className="text-[11px] leading-5 text-foreground-muted">
                        برای بررسی کامل فرآیند ثبت رزرو، یکی از وضعیت‌های موفق یا ناموفق درگاه را
                        انتخاب کنید.
                    </p>

                    <div className="flex flex-col gap-2 pt-1">
                        <Button
                            type="button"
                            variant="primary"
                            loading={isSubmittingOutcome}
                            onClick={() => handleSimulatedOutcome('success')}
                        >
                            پرداخت موفق (تایید درگاه شبیه‌سازی‌شده)
                        </Button>

                        <button
                            type="button"
                            disabled={isSubmittingOutcome}
                            onClick={() => handleSimulatedOutcome('failed')}
                            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-error-tint px-4 text-sm leading-5 font-bold text-error transition-colors hover:bg-error/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            شبیه‌سازی پرداخت ناموفق
                        </button>
                    </div>
                </Card>
            ) : (
                <Card
                    className="flex flex-col gap-2 border border-outline-soft p-4"
                    radiusClassName="rounded-2xl"
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs leading-5 font-bold text-foreground">
                            درگاه پرداخت امن بانکی
                        </span>
                        <MaskedIcon
                            src="/assets/icons/lock.svg"
                            className="h-3.5 w-2.5 shrink-0 text-primary"
                        />
                    </div>
                    <p className="text-[11px] leading-5 text-foreground-muted">
                        با انتخاب دکمه پرداخت به درگاه امن بانکی هدایت می‌شوید و پس از تکمیل تراکنش،
                        نتیجه پرداخت به صورت خودکار بررسی خواهد شد.
                    </p>
                </Card>
            )}

            <div className="mt-auto flex flex-col gap-2">
                {activeReservation.status === 'pending_payment' &&
                (!USE_MOCKS || isLiveReservation) ? (
                    <>
                        <ResumePaymentButton
                            reservationId={activeReservation.id}
                            variant={USE_MOCKS ? 'soft' : 'primary'}
                        >
                            پرداخت از طریق درگاه بانکی
                        </ResumePaymentButton>
                        {paymentId ? (
                            <Button
                                type="button"
                                variant="soft"
                                loading={isVerifying}
                                onClick={handleVerifyLive}
                            >
                                بررسی مجدد وضعیت پرداخت
                            </Button>
                        ) : null}
                    </>
                ) : null}

                <LinkButton
                    href={`/bookings/${activeReservation.id}`}
                    prefetch={false}
                    variant="soft"
                >
                    بازگشت به جزئیات رزرو
                </LinkButton>
            </div>
        </main>
    );
}
