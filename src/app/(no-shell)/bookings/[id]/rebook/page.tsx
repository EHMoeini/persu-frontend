import type { Metadata } from 'next';
import { Suspense } from 'react';

import { BookingFlowHeader } from '@/features/bookings/components/booking-flow-header';
import { BookingsLoadingState } from '@/features/bookings/components/bookings-state';
import { RebookScreen } from '@/features/bookings/components/rebook-screen';

export const metadata: Metadata = {
    title: 'تأیید رزرو مجدد | پرسو',
    description: 'انتخاب تاریخ و سانس خالی برای رزرو مجدد مجموعه ورزشی.',
};

export default function RebookPage({ params }: { params: Promise<{ id: string }> }) {
    return (
        <>
            <BookingFlowHeader title="تأیید رزرو مجدد" />
            <Suspense
                fallback={
                    <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
                        <BookingsLoadingState />
                    </main>
                }
            >
                <RebookContent params={params} />
            </Suspense>
        </>
    );
}

async function RebookContent({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    return <RebookScreen id={id} />;
}
