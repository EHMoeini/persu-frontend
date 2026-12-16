'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';

type TResumePaymentButtonProps = {
    reservationId: string;
    variant?: 'primary' | 'soft';
    size?: 'sm' | 'card';
    children: ReactNode;
};

/** Opens the client-side mocked payment screen for a pending reservation. */
export function ResumePaymentButton({
    reservationId,
    variant = 'primary',
    size = 'sm',
    children,
}: TResumePaymentButtonProps) {
    const router = useRouter();

    return (
        <Button
            type="button"
            variant={variant}
            size={size}
            onClick={() => router.push(`/bookings/${reservationId}/payment`)}
        >
            {children}
        </Button>
    );
}
