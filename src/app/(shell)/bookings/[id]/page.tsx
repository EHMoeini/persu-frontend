import type { Metadata } from 'next';

import { ReservationDetailScreen } from '@/features/bookings/components/reservation-detail-screen';

export const metadata: Metadata = {
    title: 'جزئیات رزرو | پرسو',
    description: 'جزئیات سانس رزروشده، وضعیت و امکان رزرو مجدد یا لغو.',
};

export default async function ReservationPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    return <ReservationDetailScreen id={id} />;
}
