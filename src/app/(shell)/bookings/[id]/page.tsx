import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { BackButton } from '@/components/shared/back-button';
import { HelperNote } from '@/components/ui/helper-note';
import { LinkButton } from '@/components/ui/link-button';
import { findReservation } from '@/features/bookings/bookings.logic';
import { ReservationDetails } from '@/features/bookings/components/reservation-details';

export const metadata: Metadata = {
    title: 'جزئیات رزرو | پرسو',
    description: 'جزئیات سانس رزروشده، وضعیت و امکان رزرو مجدد.',
};

export default async function ReservationPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const reservation = findReservation(id);

    if (!reservation) notFound();

    const active = reservation.status === 'active';

    return (
        <div className="flex w-full flex-col gap-4 px-4 pt-2 pb-6">
            <div className="flex items-center gap-2">
                <BackButton
                    tone="high"
                    radiusClassName="rounded-xl"
                    iconClassName="size-[13.333px]"
                />
                <h1 className="text-lg leading-7 font-bold text-foreground">جزئیات رزرو</h1>
            </div>

            <ReservationDetails reservation={reservation} />

            {active ? (
                <div className="flex flex-col gap-2">
                    <div
                        aria-disabled="true"
                        className="flex items-center justify-center rounded-xl bg-surface-muted px-4 py-3 text-xs leading-4 font-bold text-outline"
                    >
                        درحال اجرا ...
                    </div>
                    <HelperNote>
                        پس از پایان سانس می‌توانید همین رزرو را مجدداً ثبت کنید.
                    </HelperNote>
                </div>
            ) : (
                <LinkButton href={`/bookings/${reservation.id}/rebook`} prefetch={false}>
                    رزرو مجدد
                </LinkButton>
            )}

            <LinkButton href="/bookings" prefetch={false} variant="soft">
                بازگشت به رزروهای من
            </LinkButton>
        </div>
    );
}
