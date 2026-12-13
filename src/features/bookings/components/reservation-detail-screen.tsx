'use client';

import { useState } from 'react';

import { BackButton } from '@/components/shared/back-button';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { HelperNote } from '@/components/ui/helper-note';
import { LinkButton } from '@/components/ui/link-button';
import { MaskedIcon } from '@/components/ui/masked-icon';
import { snackbarEvents } from '@/utils/snackbar-events.util';

import { useBookingsAuthGuard, useCancelReservation } from '../bookings.hook';
import { mapReservation } from '../bookings.logic';
import { useReservation } from '../bookings.query';

import { BookingsErrorState, BookingsLoadingState, toBookingErrorMessage } from './bookings-state';
import { ReservationDetails } from './reservation-details';

/** Live booking detail & post-payment confirmation view with cancel and payment actions. */
export function ReservationDetailScreen({
    id,
    confirmed = false,
}: {
    id: string;
    confirmed?: boolean;
}) {
    const authStatus = useBookingsAuthGuard();
    const [cancelOpen, setCancelOpen] = useState(false);
    const { data, isLoading, isError, error, refetch } = useReservation(id);
    const { mutate: cancelBooking, isPending: isCancelling } = useCancelReservation(id);

    const reservation = data ? mapReservation(data) : undefined;
    const showLoading = authStatus !== 'authenticated' || isLoading;
    const pageTitle = reservation?.status === 'confirmed' ? 'تایید نهایی رزرو' : 'جزئیات رزرو';

    const handleConfirmCancel = () => {
        cancelBooking(undefined, {
            onSuccess: () => {
                setCancelOpen(false);
                snackbarEvents.emit('رزرو با موفقیت لغو شد.', 'success');
            },
            onError: (err) => {
                setCancelOpen(false);
                snackbarEvents.emit(toBookingErrorMessage(err), 'error');
            },
        });
    };

    return (
        <div className="flex w-full flex-col gap-4 px-4 pt-2 pb-6">
            <div className="flex items-center gap-2">
                <BackButton
                    tone="high"
                    radiusClassName="rounded-xl"
                    iconClassName="size-[13.333px]"
                />
                <h1 className="text-lg leading-7 font-bold text-foreground">{pageTitle}</h1>
            </div>

            {showLoading ? (
                <BookingsLoadingState />
            ) : isError || !reservation ? (
                <BookingsErrorState
                    message={error ? toBookingErrorMessage(error) : 'رزرو مورد نظر پیدا نشد.'}
                    onRetry={() => refetch()}
                />
            ) : (
                <>
                    <ReservationDetails reservation={reservation} highlighted={confirmed} />

                    {reservation.status === 'pending_payment' ? (
                        <div className="flex flex-col gap-2">
                            <LinkButton
                                href={`/bookings/${reservation.id}/payment`}
                                prefetch={false}
                                variant="primary"
                            >
                                تکمیل پرداخت
                            </LinkButton>
                            <HelperNote>
                                در صورت تکمیل نشدن پرداخت تا پایان مهلت، سانس به‌صورت خودکار آزاد
                                می‌شود.
                            </HelperNote>
                        </div>
                    ) : reservation.status === 'confirmed' ? (
                        <div className="flex flex-col gap-2.5">
                            <LinkButton
                                href="/bookings"
                                prefetch={false}
                                variant="primary"
                                leadingIcon={
                                    <MaskedIcon
                                        src="/assets/icons/landing/nav-bookings.svg"
                                        className="h-4.5 w-4 text-on-accent"
                                    />
                                }
                            >
                                مشاهده رزروهای من
                            </LinkButton>
                            <LinkButton
                                href="/"
                                prefetch={false}
                                variant="surface"
                                className="border border-outline-muted text-foreground"
                            >
                                بازگشت به صفحه اصلی
                            </LinkButton>
                        </div>
                    ) : (
                        <LinkButton href={`/bookings/${reservation.id}/rebook`} prefetch={false}>
                            رزرو مجدد
                        </LinkButton>
                    )}

                    {reservation.canCancel ? (
                        <Button
                            type="button"
                            variant="soft"
                            onClick={() => setCancelOpen(true)}
                            disabled={isCancelling}
                        >
                            لغو رزرو
                        </Button>
                    ) : null}

                    {reservation.status !== 'confirmed' ? (
                        <LinkButton href="/bookings" prefetch={false} variant="soft">
                            بازگشت به رزروهای من
                        </LinkButton>
                    ) : null}

                    <BottomSheet
                        open={cancelOpen}
                        onClose={() => setCancelOpen(false)}
                        title="لغو رزرو"
                        dismissible={!isCancelling}
                    >
                        <div className="flex flex-col gap-4">
                            <p className="text-xs leading-5 text-foreground-muted">
                                آیا از لغو رزرو «{reservation.facilityName}» اطمینان دارید؟ با لغو،
                                سانس آزاد می‌شود.
                            </p>
                            <div className="flex flex-col gap-2">
                                <Button
                                    type="button"
                                    loading={isCancelling}
                                    onClick={handleConfirmCancel}
                                >
                                    بله، لغو رزرو
                                </Button>
                                <Button
                                    type="button"
                                    variant="soft"
                                    disabled={isCancelling}
                                    onClick={() => setCancelOpen(false)}
                                >
                                    انصراف
                                </Button>
                            </div>
                        </div>
                    </BottomSheet>
                </>
            )}
        </div>
    );
}
