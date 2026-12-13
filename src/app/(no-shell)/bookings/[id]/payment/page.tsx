import type { Metadata } from 'next';

import { BookingFlowHeader } from '@/features/bookings/components/booking-flow-header';
import { PaymentScreen } from '@/features/bookings/components/payment-screen';

export const metadata: Metadata = {
    title: 'پرداخت رزرو | پرسو',
    description: 'بررسی و تایید پرداخت رزرو سانس ورزشی.',
};

export default async function PaymentPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    return (
        <>
            <BookingFlowHeader title="پرداخت رزرو" />
            <PaymentScreen id={id} />
        </>
    );
}
