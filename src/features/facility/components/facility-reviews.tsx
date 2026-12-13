import { Card } from '@/components/ui/card';
import { DesignIcon } from '@/components/ui/design-icon';
import { formatRating, toPersianDigits } from '@/utils/shared.util';

/** Rating summary; hidden when the facility has no recorded ratings yet. */
export function FacilityReviews({ rating, ratingCount }: { rating: number; ratingCount: number }) {
    if (ratingCount <= 0) return null;

    return (
        <section aria-labelledby="facility-reviews-title" className="px-4 pb-6">
            <Card radiusClassName="rounded-2xl" className="flex items-center justify-between p-4">
                <div className="flex min-w-0 items-center gap-2">
                    <h2
                        id="facility-reviews-title"
                        className="truncate text-sm leading-5 font-bold text-foreground"
                    >
                        امتیاز بازیکنان
                    </h2>

                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-tangerine-light px-2 py-0.5 text-xs leading-4 font-bold text-on-secondary-container">
                        <DesignIcon
                            src="/assets/icons/search/star.svg"
                            className="h-[9.5px] w-2.5"
                        />
                        <span>{formatRating(rating)}</span>
                    </span>
                </div>

                <span className="shrink-0 text-xs leading-4 text-foreground-muted">
                    بر اساس {toPersianDigits(String(ratingCount))} امتیاز
                </span>
            </Card>
        </section>
    );
}
