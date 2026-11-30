import type { Metadata } from 'next';

import { BookingsScreen } from '@/features/bookings/components/bookings-screen';

export const metadata: Metadata = {
    title: 'رزروهای من | پرسو',
    description: 'تاریخچه رزروها، سانس‌های فعال و امکان رزرو مجدد مجموعه‌های ورزشی.',
};

export default function BookingsPage() {
    return <BookingsScreen />;
}
