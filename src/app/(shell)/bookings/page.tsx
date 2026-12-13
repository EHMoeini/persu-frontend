import type { Metadata } from 'next';
import { Suspense } from 'react';

import { BookingsScreen } from '@/features/bookings/components/bookings-screen';
import { BookingsLoadingState } from '@/features/bookings/components/bookings-state';

export const metadata: Metadata = {
    title: 'رزروهای من | پرسو',
    description: 'تاریخچه رزروها، سانس‌های فعال و امکان رزرو مجدد مجموعه‌های ورزشی.',
};

export default function BookingsPage() {
    return (
        <Suspense
            fallback={
                <div className="flex w-full flex-col gap-3.5 px-4 pt-2 pb-6">
                    <BookingsLoadingState />
                </div>
            }
        >
            <BookingsScreen />
        </Suspense>
    );
}
