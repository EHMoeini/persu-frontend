'use client';

import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/link-button';
import { isHttpError } from '@/utils/http/http-core';

import { useFooterInView } from '../facility.hook';
import {
    buildWeekDays,
    formatWeekRangeLabel,
    mapFacilityDetail,
    toJalaliDateParam,
    toSelectedSlot,
    toSlotKey,
} from '../facility.logic';
import type { IAvailabilitySlot, ISelectedSlot } from '../facility.models';
import { useFacilityAvailability, useFacilityDetail } from '../facility.query';

import { FacilityBookingBar } from './facility-booking-bar';
import { FacilityGallery } from './facility-gallery';
import { FacilityOverview } from './facility-overview';
import { FacilityReviews } from './facility-reviews';
import { FacilitySchedule } from './facility-schedule';
import { FacilityTopBar } from './facility-top-bar';

/** Skeleton shown while the facility route params or detail query settle. */
export function FacilityLoadingState() {
    return (
        <div aria-busy="true" className="flex w-full flex-col gap-4 px-4 py-4">
            <div className="h-6 w-48 animate-pulse rounded bg-surface-high" />
            <div className="aspect-[16/10] w-full animate-pulse rounded-2xl bg-surface-high" />
            <div className="h-56 w-full animate-pulse rounded-2xl bg-surface-high" />
            <div className="h-64 w-full animate-pulse rounded-2xl bg-surface-high" />
        </div>
    );
}

/** Live facility detail screen backed by `/api/facilities/{id}` and `/availability`. */
export function FacilityScreen({ facilityId }: { facilityId: string }) {
    const todayDate = useMemo(() => toJalaliDateParam(new Date()), []);
    const [weekOffset, setWeekOffset] = useState(0);
    const [selectedDate, setSelectedDate] = useState(todayDate);
    const [selection, setSelection] = useState<ISelectedSlot | null>(null);

    const footerInView = useFooterInView();
    const detailQuery = useFacilityDetail(facilityId);
    const availabilityQuery = useFacilityAvailability(facilityId, selectedDate);

    const days = useMemo(() => buildWeekDays(weekOffset), [weekOffset]);
    const weekLabel = useMemo(() => formatWeekRangeLabel(days), [days]);

    if (detailQuery.isPending) {
        return <FacilityLoadingState />;
    }

    if (detailQuery.isError || !detailQuery.data) {
        const notFound = isHttpError(detailQuery.error) && detailQuery.error.status === 404;

        return (
            <div className="px-4 py-8">
                <Card
                    radiusClassName="rounded-2xl"
                    className="flex flex-col items-center gap-4 px-6 py-8 text-center"
                >
                    <div className="flex flex-col gap-1">
                        <h1 className="text-base leading-6 font-bold text-foreground">
                            {notFound
                                ? 'مجموعه ورزشی مورد نظر پیدا نشد'
                                : 'دریافت اطلاعات مجموعه ناموفق بود'}
                        </h1>
                        <p className="text-xs leading-5 text-foreground-muted">
                            {notFound
                                ? 'ممکن است این مجموعه حذف شده یا شناسه آن معتبر نباشد.'
                                : 'اتصال خود را بررسی کنید و دوباره تلاش کنید.'}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2">
                        {!notFound ? (
                            <Button variant="soft" onClick={() => void detailQuery.refetch()}>
                                تلاش دوباره
                            </Button>
                        ) : null}
                        <LinkButton href="/search" variant="primary">
                            بازگشت به جستجو
                        </LinkButton>
                    </div>
                </Card>
            </div>
        );
    }

    const detail = mapFacilityDetail(detailQuery.data);
    const freeSlotsToday =
        selectedDate === todayDate && availabilityQuery.data?.date === todayDate
            ? availabilityQuery.data.slots.filter((slot) => slot.available).length
            : undefined;

    const selectDate = (date: string) => {
        setSelectedDate(date);
        setSelection(null);
    };

    const shiftWeek = (delta: number) => {
        const nextOffset = Math.max(0, weekOffset + delta);
        const nextDays = buildWeekDays(nextOffset);
        setWeekOffset(nextOffset);
        setSelectedDate(nextDays[0]?.date ?? todayDate);
        setSelection(null);
    };

    const selectSlot = (slot: IAvailabilitySlot) => {
        const activeDay = days.find((day) => day.date === selectedDate);
        const availability = availabilityQuery.data;
        if (!activeDay || !availability) return;

        const key = toSlotKey(activeDay.date, slot.start);
        setSelection((current) =>
            current?.key === key ? null : toSelectedSlot(activeDay, slot, availability),
        );
    };

    return (
        <div className="flex w-full flex-col pb-[calc(env(safe-area-inset-bottom)+10rem)]">
            <FacilityTopBar name={detail.name} />
            <FacilityGallery detail={detail} freeSlotsToday={freeSlotsToday} />
            <FacilityOverview detail={detail} />
            <FacilityReviews rating={detail.rating} ratingCount={detail.ratingCount} />
            <FacilitySchedule
                days={days}
                weekLabel={weekLabel}
                selectedDate={selectedDate}
                canGoPrevWeek={weekOffset > 0}
                onSelectDate={selectDate}
                onPrevWeek={() => shiftWeek(-1)}
                onNextWeek={() => shiftWeek(1)}
                availability={availabilityQuery.data}
                isLoading={availabilityQuery.isPending}
                isError={availabilityQuery.isError}
                onRetry={() => void availabilityQuery.refetch()}
                selectedSlotKey={selection?.key ?? null}
                onSelectSlot={selectSlot}
            />
            <FacilityBookingBar selection={selection} hidden={footerInView} />
        </div>
    );
}
