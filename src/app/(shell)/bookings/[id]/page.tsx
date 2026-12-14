import type { Metadata } from 'next';
import { Suspense } from 'react';

import { BookingsLoadingState } from '@/features/bookings/components/bookings-state';
import { ReservationDetailScreen } from '@/features/bookings/components/reservation-detail-screen';

export const metadata: Metadata = {
    title: 'جزئیات رزرو | پرسو',
    description: 'جزئیات سانس رزروشده، تایید نهایی و امکان رزرو مجدد یا لغو.',
};

type TReservationPageProps = {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ confirmed?: string }>;
};

export default function ReservationPage({ params, searchParams }: TReservationPageProps) {
    return (
        <Suspense
            fallback={
                <div className="flex w-full flex-col gap-4 px-4 pt-2 pb-6">
                    <BookingsLoadingState />
                </div>
            }
        >
            <ReservationDetailContent params={params} searchParams={searchParams} />
        </Suspense>
    );
}

async function ReservationDetailContent({ params, searchParams }: TReservationPageProps) {
    const [{ id }, { confirmed }] = await Promise.all([params, searchParams]);

    return <ReservationDetailScreen id={id} confirmed={confirmed === '1'} />;
}
