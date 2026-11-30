import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { findReservation } from '@/features/bookings/bookings.logic';
import { BookingFlowHeader } from '@/features/bookings/components/booking-flow-header';
import { PaymentScreen } from '@/features/bookings/components/payment-screen';

export const metadata: Metadata = {
    title: 'پرداخت رزرو | پرسو',
    description: 'پرداخت آزمایشی رزرو مجدد سانس ورزشی.',
};

export default async function PaymentPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const reservation = findReservation(id);

    if (!reservation) notFound();

    return (
        <>
            <BookingFlowHeader title="پرداخت" />
            <PaymentScreen reservation={reservation} />
        </>
    );
}
