'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DesignIcon } from '@/components/ui/design-icon';
import { MaskedIcon } from '@/components/ui/masked-icon';
import { formatToman, toPersianDigits } from '@/utils/shared.util';

import { MAX_PLAYERS, MAX_SESSIONS, MIN_PLAYERS, MIN_SESSIONS, toSlotKey } from '../facility.logic';
import type {
    IAvailabilityResponse,
    IAvailabilitySlot,
    IJalaliDayOption,
} from '../facility.models';

type TFacilityScheduleProps = {
    days: readonly IJalaliDayOption[];
    weekLabel: string;
    selectedDate: string;
    canGoPrevWeek: boolean;
    onSelectDate: (date: string) => void;
    onPrevWeek: () => void;
    onNextWeek: () => void;
    sessions: number;
    players: number;
    basePricePerSession: number;
    onSessionsChange: (next: number) => void;
    onPlayersChange: (next: number) => void;
    availability?: IAvailabilityResponse;
    isLoading: boolean;
    isError: boolean;
    onRetry: () => void;
    selectedSlotKey: string | null;
    onSelectSlot: (slot: IAvailabilitySlot) => void;
};

const BADGE_LABELS = {
    today: 'امروز',
    tomorrow: 'فردا',
} as const;

const BADGE_CLASS_NAMES = {
    today: 'bg-primary text-on-accent',
    tomorrow: 'bg-surface-sunken text-foreground-muted',
} as const;

const LEGEND_ITEMS = [
    {
        id: 'free',
        label: 'آزاد (قابل رزرو)',
        className: 'bg-surface-card ring-1 ring-outline-muted/30',
    },
    { id: 'selected', label: 'انتخاب شما', className: 'bg-primary' },
    { id: 'reserved', label: 'رزرو شده / تکمیل', className: 'bg-surface-high/60' },
] as const;

const NAVIGATOR_BUTTON_CLASS_NAME =
    'flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-card transition-colors hover:bg-surface-high disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

type TCountStepperProps = {
    label: string;
    value: number;
    min: number;
    max: number;
    unit: string;
    onChange: (next: number) => void;
};

function CountStepper({ label, value, min, max, unit, onChange }: TCountStepperProps) {
    return (
        <div className="flex items-center justify-between gap-3">
            <span className="text-xs leading-5 font-medium text-foreground-muted">{label}</span>
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    aria-label={`کاهش ${label}`}
                    disabled={value <= min}
                    onClick={() => onChange(Math.max(min, value - 1))}
                    className={`${NAVIGATOR_BUTTON_CLASS_NAME} text-sm font-bold text-primary`}
                >
                    <span aria-hidden>−</span>
                </button>
                <span className="min-w-16 text-center text-xs leading-5 font-bold text-foreground">
                    {toPersianDigits(String(value))} {unit}
                </span>
                <button
                    type="button"
                    aria-label={`افزایش ${label}`}
                    disabled={value >= max}
                    onClick={() => onChange(Math.min(max, value + 1))}
                    className={`${NAVIGATOR_BUTTON_CLASS_NAME} text-sm font-bold text-primary`}
                >
                    <span aria-hidden>+</span>
                </button>
            </div>
        </div>
    );
}

/** Single-date availability viewer with a 7-day Jalali selector strip and week stepper. */
export function FacilitySchedule({
    days,
    weekLabel,
    selectedDate,
    canGoPrevWeek,
    onSelectDate,
    onPrevWeek,
    onNextWeek,
    sessions,
    players,
    basePricePerSession,
    onSessionsChange,
    onPlayersChange,
    availability,
    isLoading,
    isError,
    onRetry,
    selectedSlotKey,
    onSelectSlot,
}: TFacilityScheduleProps) {
    const slots = availability?.slots ?? [];
    const freeCount = slots.filter((slot) => slot.available).length;
    const activeDay = days.find((day) => day.date === selectedDate);
    const totalPrice = availability?.totalPrice ?? basePricePerSession * sessions;
    const durationMinutes = availability?.durationMinutes ?? sessions * 60;

    return (
        <section aria-labelledby="facility-schedule-title" className="px-4 pb-6">
            <Card radiusClassName="rounded-2xl" className="flex flex-col p-4">
                <div className="flex flex-col gap-0.5 pb-4">
                    <h2
                        id="facility-schedule-title"
                        className="flex items-center gap-2 text-lg leading-7 font-bold text-foreground"
                    >
                        <DesignIcon
                            src="/assets/icons/facility/calendar.svg"
                            className="h-[16.667px] w-[15px]"
                        />
                        <span>جدول رزرواسیون سانس‌ها</span>
                    </h2>

                    <p className="text-xs leading-4 text-foreground-muted">
                        تاریخ مورد نظر را انتخاب و روی سانس آزاد کلیک نمایید.
                    </p>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl bg-surface-muted p-2.5">
                    <button
                        type="button"
                        aria-label="هفته قبل"
                        disabled={!canGoPrevWeek}
                        onClick={onPrevWeek}
                        className={NAVIGATOR_BUTTON_CLASS_NAME}
                    >
                        <MaskedIcon
                            src="/assets/icons/landing/chevron-down.svg"
                            className="h-[5.55px] w-[9px] -rotate-90 text-foreground"
                        />
                    </button>

                    <span className="flex min-w-0 flex-1 items-center justify-center gap-2">
                        <DesignIcon
                            src="/assets/icons/facility/week-info.svg"
                            className="h-[13.333px] w-3 shrink-0"
                        />
                        <span className="truncate text-right text-xs leading-4 font-bold text-foreground">
                            {weekLabel}
                        </span>
                    </span>

                    <button
                        type="button"
                        aria-label="هفته بعد"
                        onClick={onNextWeek}
                        className={NAVIGATOR_BUTTON_CLASS_NAME}
                    >
                        <MaskedIcon
                            src="/assets/icons/landing/chevron-down.svg"
                            className="h-[5.55px] w-[9px] rotate-90 text-foreground"
                        />
                    </button>
                </div>

                <div className="mt-3 flex [scrollbar-width:none] gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden">
                    {days.map((day) => {
                        const active = day.date === selectedDate;

                        return (
                            <button
                                key={day.date}
                                type="button"
                                aria-pressed={active}
                                onClick={() => onSelectDate(day.date)}
                                className={`flex min-w-22 shrink-0 flex-col items-center gap-1 rounded-xl px-2.5 py-2.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                                    active
                                        ? 'bg-primary text-on-accent shadow-action'
                                        : 'bg-surface-muted text-foreground hover:bg-surface-high'
                                }`}
                            >
                                <span className="text-[11px] leading-4 font-semibold">
                                    {day.weekdayLabel}
                                </span>
                                <span
                                    className={`text-xs leading-4 font-bold ${
                                        active ? 'text-on-accent' : 'text-foreground'
                                    }`}
                                >
                                    {day.shortDateLabel}
                                </span>
                                {day.badge ? (
                                    <span
                                        className={`rounded-full px-1.5 py-0.5 text-[10px] leading-[14px] font-bold ${
                                            active
                                                ? 'bg-surface-card/20 text-on-accent'
                                                : BADGE_CLASS_NAMES[day.badge]
                                        }`}
                                    >
                                        {BADGE_LABELS[day.badge]}
                                    </span>
                                ) : null}
                            </button>
                        );
                    })}
                </div>

                <div className="mt-3 flex flex-col gap-2.5 rounded-xl bg-surface-muted p-3">
                    <CountStepper
                        label="تعداد سانس"
                        value={sessions}
                        min={MIN_SESSIONS}
                        max={MAX_SESSIONS}
                        unit="سانس"
                        onChange={onSessionsChange}
                    />
                    <CountStepper
                        label="تعداد نفرات"
                        value={players}
                        min={MIN_PLAYERS}
                        max={MAX_PLAYERS}
                        unit="نفر"
                        onChange={onPlayersChange}
                    />
                    <div className="flex items-center justify-between gap-2 border-t border-surface-high/70 pt-2.5 text-xs leading-5">
                        <span className="text-foreground-muted">
                            مبلغ کل ({toPersianDigits(String(durationMinutes))} دقیقه)
                        </span>
                        <span className="font-bold text-primary">
                            {formatToman(totalPrice)} تومان
                        </span>
                    </div>
                </div>

                <ul className="flex flex-wrap items-center gap-4 py-4">
                    {LEGEND_ITEMS.map((item) => (
                        <li
                            key={item.id}
                            className="flex items-center gap-1.5 text-xs leading-4 text-foreground-muted"
                        >
                            <span
                                aria-hidden
                                className={`size-3.5 rounded-[6px] ${item.className}`}
                            />
                            <span>{item.label}</span>
                        </li>
                    ))}
                </ul>

                <div className="flex flex-col gap-3 rounded-xl bg-surface-muted p-3">
                    <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm leading-5 font-bold text-foreground">
                            {activeDay?.fullLabel ?? toPersianDigits(selectedDate)}
                        </p>

                        {!isLoading && !isError && availability ? (
                            <p className="shrink-0 text-[11px] leading-[16.5px] font-medium text-foreground">
                                {freeCount > 0
                                    ? `${toPersianDigits(String(freeCount))} سانس خالی`
                                    : 'ظرفیت تکمیل'}
                            </p>
                        ) : null}
                    </div>

                    {isLoading ? (
                        <div aria-busy="true" className="grid grid-cols-2 gap-2">
                            {Array.from({ length: 4 }, (_, index) => (
                                <div
                                    key={index}
                                    className="h-14 animate-pulse rounded-xl bg-surface-high"
                                />
                            ))}
                        </div>
                    ) : isError ? (
                        <div className="flex flex-col items-center gap-2 py-4 text-center">
                            <p className="text-xs leading-5 text-foreground-muted">
                                دریافت سانس‌های این تاریخ ناموفق بود.
                            </p>
                            <Button variant="soft" onClick={onRetry}>
                                تلاش دوباره
                            </Button>
                        </div>
                    ) : slots.length === 0 ? (
                        <p className="py-4 text-center text-xs leading-5 text-foreground-muted">
                            سانسی برای این تاریخ ثبت نشده است.
                        </p>
                    ) : (
                        <div className="grid grid-cols-2 gap-2">
                            {slots.map((slot) => {
                                const timeLabel = `${slot.start} - ${slot.end}`;

                                if (!slot.available) {
                                    return (
                                        <div
                                            key={slot.start}
                                            className="flex flex-col gap-0.5 rounded-xl bg-surface-high/60 px-3 py-2.5 opacity-50"
                                        >
                                            <span className="text-center text-xs leading-4 font-semibold text-outline line-through">
                                                {timeLabel}
                                            </span>
                                            <span className="text-center text-[10px] leading-[15px] text-outline">
                                                رزرو شد
                                            </span>
                                        </div>
                                    );
                                }

                                const slotKey = toSlotKey(selectedDate, slot.start);
                                const selected = slotKey === selectedSlotKey;

                                return (
                                    <button
                                        key={slot.start}
                                        type="button"
                                        aria-pressed={selected}
                                        onClick={() => onSelectSlot(slot)}
                                        className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-3 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                                            selected
                                                ? 'bg-primary text-on-accent shadow-action'
                                                : 'bg-surface-card hover:bg-surface-high'
                                        }`}
                                    >
                                        {selected ? (
                                            <span className="flex items-center justify-center gap-2">
                                                <MaskedIcon
                                                    src="/assets/icons/facility/check-circle.svg"
                                                    className="size-[11.667px]"
                                                />
                                                <span className="text-xs leading-4 font-bold">
                                                    {timeLabel}
                                                </span>
                                            </span>
                                        ) : (
                                            <span className="text-xs leading-4 font-bold text-foreground">
                                                {timeLabel}
                                            </span>
                                        )}

                                        <span
                                            className={`text-center text-[10px] leading-[15px] font-semibold ${
                                                selected ? 'text-primary-fixed' : 'text-primary'
                                            }`}
                                        >
                                            {formatToman(availability?.totalPrice ?? 0)} تومان
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </Card>
        </section>
    );
}
