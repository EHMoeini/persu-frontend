import type { Metadata } from 'next';

import { BookingFlowHeader } from '@/features/bookings/components/booking-flow-header';
import { RebookScreen } from '@/features/bookings/components/rebook-screen';

export const metadata: Metadata = {
    title: 'تأیید رزرو مجدد | پرسو',
    description: 'انتخاب تاریخ و سانس خالی برای رزرو مجدد مجموعه ورزشی.',
};

export default async function RebookPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    return (
        <>
            <BookingFlowHeader title="تأیید رزرو مجدد" />
            <RebookScreen id={id} />
        </>
    );
}
