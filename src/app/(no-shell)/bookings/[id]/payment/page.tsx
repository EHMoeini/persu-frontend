import type { Metadata } from 'next';

import { BookingFlowHeader } from '@/features/bookings/components/booking-flow-header';
import { PaymentScreen } from '@/features/bookings/components/payment-screen';

export const metadata: Metadata = {
    title: 'وضعیت پرداخت | پرسو',
    description: 'بررسی و تأیید وضعیت پرداخت رزرو سانس ورزشی.',
};

export default async function PaymentPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    return (
        <>
            <BookingFlowHeader title="وضعیت پرداخت" />
            <PaymentScreen id={id} />
        </>
    );
}
