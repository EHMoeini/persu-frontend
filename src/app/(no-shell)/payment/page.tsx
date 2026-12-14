import type { Metadata } from 'next';
import { Suspense } from 'react';

import { BookingFlowHeader } from '@/features/bookings/components/booking-flow-header';
import { BookingsLoadingState } from '@/features/bookings/components/bookings-state';
import { PaymentEntryScreen } from '@/features/bookings/components/payment-entry-screen';

export const metadata: Metadata = {
    title: 'نتیجه پرداخت | پرسو',
    description: 'نتیجه پرداخت رزرو و وضعیت تایید تراکنش.',
};

export default function PaymentResultPage() {
    return (
        <>
            <BookingFlowHeader title="پرداخت رزرو" />
            <Suspense
                fallback={
                    <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
                        <BookingsLoadingState />
                    </main>
                }
            >
                <PaymentEntryScreen />
            </Suspense>
        </>
    );
}
