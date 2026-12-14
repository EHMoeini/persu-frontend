import { Card } from '@/components/ui/card';
import { MaskedIcon } from '@/components/ui/masked-icon';

/** Shown when the selected history window has no reservations. */
export function BookingsEmptyState() {
    return (
        <Card
            className="flex flex-col items-center gap-2 px-6 py-8 text-center"
            radiusClassName="rounded-2xl"
        >
            <span className="flex size-12 items-center justify-center rounded-full bg-surface-muted">
                <MaskedIcon
                    src="/assets/icons/landing/nav-bookings.svg"
                    className="h-[18.333px] w-[16.5px] text-primary"
                />
            </span>

            <h2 className="text-sm leading-5 font-bold text-foreground">
                رزروی در این بازه پیدا نشد
            </h2>
            <p className="text-xs leading-5 text-foreground-muted">
                بازه زمانی دیگری را انتخاب کنید یا همه رزروها را ببینید.
            </p>
        </Card>
    );
}
