'use client';

import { Carousel, type CarouselSlide } from '@/components/ui/carousel';
import { DesignIcon } from '@/components/ui/design-icon';

import { usePopularFacilities } from '../landing.query';

import { PopularFacilityCard } from './popular-facility-card';

/** Live popular-facilities carousel; hidden when the API returns no items. */
export function PopularFacilitiesCarousel() {
    const { data } = usePopularFacilities();
    const facilities = data?.results ?? [];

    if (facilities.length === 0) return null;

    const slides: readonly CarouselSlide[] = facilities.map((facility) => ({
        id: facility.id,
        label: facility.name,
        content: <PopularFacilityCard facility={facility} />,
    }));

    return (
        <div className="mt-5">
            <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-1.5">
                    <DesignIcon
                        src="/assets/icons/landing/popular-venues.svg"
                        className="h-[14.25px] w-3"
                    />
                    <span className="text-xs leading-4 font-bold text-foreground">
                        محبوب‌ترین سالن‌ها و زمین‌ها
                    </span>
                </div>

                <div className="flex items-center gap-1">
                    <span className="text-[10px] leading-[15px] font-medium text-primary">
                        ورق بزنید
                    </span>
                    <DesignIcon
                        src="/assets/icons/landing/swipe-hint.svg"
                        className="h-[12.25px] w-[11.667px]"
                    />
                </div>
            </div>

            <Carousel
                ariaLabel="محبوب‌ترین سالن‌ها و زمین‌ها"
                slides={slides}
                autoplayInterval={0}
                slideWidthClassName="w-[220px]"
                slideSnap="start"
                viewportClassName="mt-2.5 gap-1.5 pt-0.5 pb-2"
            />
        </div>
    );
}
