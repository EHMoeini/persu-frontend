import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { Card } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/link-button';
import { findReservation, formatToman } from '@/features/bookings/bookings.logic';
import { BookingFlowHeader } from '@/features/bookings/components/booking-flow-header';
import { ReservationDetails } from '@/features/bookings/components/reservation-details';

export const metadata: Metadata = {
    title: 'تأیید رزرو مجدد | پرسو',
    description: 'بازبینی سانس و ادامه به پرداخت برای رزرو مجدد.',
};

export default async function RebookPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const reservation = findReservation(id);

    if (!reservation) notFound();

    return (
        <>
            <BookingFlowHeader title="تأیید رزرو مجدد" />

            <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
                <ReservationDetails reservation={reservation} />

                <Card className="p-4" radiusClassName="rounded-2xl">
                    <h2 className="text-sm leading-5 font-bold text-foreground">خلاصه پرداخت</h2>

                    <div className="mt-3 flex flex-col gap-2 text-xs leading-5">
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-foreground-muted">مبلغ سانس</span>
                            <span className="font-medium text-foreground">
                                {formatToman(reservation.price)} تومان
                            </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                            <span className="text-foreground-muted">هزینه خدمات</span>
                            <span className="font-medium text-foreground">۰ تومان</span>
                        </div>

                        <div aria-hidden className="h-px bg-surface-muted" />

                        <div className="flex items-center justify-between gap-3">
                            <span className="font-bold text-foreground">مبلغ قابل پرداخت</span>
                            <span className="font-bold text-primary">
                                {formatToman(reservation.price)} تومان
                            </span>
                        </div>
                    </div>
                </Card>

                <p className="text-[11px] leading-4 text-outline">
                    این مرحله آزمایشی است؛ با ادامه، وارد درگاه پرداخت شبیه‌سازی‌شده می‌شوید.
                </p>

                <div className="mt-auto flex flex-col gap-2">
                    <LinkButton href={`/bookings/${reservation.id}/payment`} prefetch={false}>
                        ادامه و پرداخت
                    </LinkButton>
                    <LinkButton
                        href={`/bookings/${reservation.id}`}
                        prefetch={false}
                        variant="soft"
                    >
                        انصراف
                    </LinkButton>
                </div>
            </main>
        </>
    );
}
