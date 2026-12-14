'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { snackbarEvents } from '@/utils/snackbar-events.util';

import { useInitiatePayment } from '../bookings.hook';

import { toBookingErrorMessage } from './bookings-state';

type TResumePaymentButtonProps = {
    reservationId: string;
    variant?: 'primary' | 'soft';
    size?: 'sm' | 'card';
    children: ReactNode;
};

/** Initiates/resumes a pending reservation payment and navigates to the gateway URL. */
export function ResumePaymentButton({
    reservationId,
    variant = 'primary',
    size = 'sm',
    children,
}: TResumePaymentButtonProps) {
    const router = useRouter();
    const { mutate: resumePayment, isPending } = useInitiatePayment(reservationId);

    const handleClick = () => {
        resumePayment(undefined, {
            onSuccess: (data) => {
                if (!data.paymentUrl) {
                    router.refresh();
                    return;
                }

                if (data.paymentUrl.startsWith('/')) {
                    router.push(data.paymentUrl);
                } else {
                    window.location.assign(data.paymentUrl);
                }
            },
            onError: (err) => {
                snackbarEvents.emit(toBookingErrorMessage(err), 'error');
            },
        });
    };

    return (
        <Button
            type="button"
            variant={variant}
            size={size}
            loading={isPending}
            onClick={handleClick}
        >
            {children}
        </Button>
    );
}
