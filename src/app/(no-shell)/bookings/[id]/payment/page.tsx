import type { Metadata } from 'next';
import { Suspense } from 'react';

import { BookingFlowHeader } from '@/features/bookings/components/booking-flow-header';
import { BookingsLoadingState } from '@/features/bookings/components/bookings-state';
import { PaymentScreen } from '@/features/bookings/components/payment-screen';

export const metadata: Metadata = {
    title: 'پرداخت رزرو | پرسو',
    description: 'بررسی و تایید پرداخت رزرو سانس ورزشی.',
};

export default function PaymentPage({ params }: { params: Promise<{ id: string }> }) {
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
                <PaymentContent params={params} />
            </Suspense>
        </>
    );
}

async function PaymentContent({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    return <PaymentScreen id={id} />;
}
