'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/link-button';
import { MaskedIcon } from '@/components/ui/masked-icon';
import { Spinner } from '@/components/ui/spinner';

import { useBookingsAuthGuard, useCreateReservation } from '../bookings.hook';
import {
    buildRebookDateOptions,
    formatPersianNumber,
    formatToman,
    mapReservation,
} from '../bookings.logic';
import type { IReservation } from '../bookings.models';
import { useFacilityAvailability, useReservation } from '../bookings.query';

import { BookingsErrorState, BookingsLoadingState, toBookingErrorMessage } from './bookings-state';

const STEPPER_BUTTON_CLASS_NAME =
    'flex size-8 items-center justify-center rounded-lg bg-surface-high text-sm font-bold text-primary transition-colors hover:bg-primary-fixed disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

type TStepperProps = {
    label: string;
    value: number;
    min: number;
    max: number;
    unit: string;
    onChange: (next: number) => void;
};

function CountStepper({ label, value, min, max, unit, onChange }: TStepperProps) {
    return (
        <div className="flex items-center justify-between gap-3">
            <span className="text-xs leading-5 text-foreground-muted">{label}</span>
            <div className="flex items-center gap-2.5">
                <button
                    type="button"
                    aria-label={`کاهش ${label}`}
                    disabled={value <= min}
                    onClick={() => onChange(Math.max(min, value - 1))}
                    className={STEPPER_BUTTON_CLASS_NAME}
                >
                    −
                </button>
                <span className="min-w-14 text-center text-xs leading-5 font-bold text-foreground">
                    {formatPersianNumber(value)} {unit}
                </span>
                <button
                    type="button"
                    aria-label={`افزایش ${label}`}
                    disabled={value >= max}
                    onClick={() => onChange(Math.min(max, value + 1))}
                    className={STEPPER_BUTTON_CLASS_NAME}
                >
                    +
                </button>
            </div>
        </div>
    );
}

function RebookForm({ reservation }: { reservation: IReservation }) {
    const router = useRouter();
    const dateOptions = useMemo(() => buildRebookDateOptions(7), []);
    const [selectedDate, setSelectedDate] = useState(dateOptions[0]?.jalaliDate ?? '');
    const [sessions, setSessions] = useState(reservation.sessions);
    const [players, setPlayers] = useState(reservation.players);
    const [selectedStart, setSelectedStart] = useState('');
    const [submitError, setSubmitError] = useState('');

    const {
        data: availability,
        isLoading: isLoadingSlots,
        isError: isSlotsError,
        refetch: refetchSlots,
    } = useFacilityAvailability(reservation.facilityId, selectedDate, sessions);

    const { mutate: submitReservation, isPending: isSubmitting } = useCreateReservation();

    const activeSlotAvailable = availability?.slots.some(
        (slot) => slot.start === selectedStart && slot.available,
    );
    const effectiveStart = activeSlotAvailable ? selectedStart : '';
    const pricePerSession = availability?.pricePerSession ?? reservation.pricePerSession;
    const totalPrice = availability?.totalPrice ?? reservation.pricePerSession * sessions;

    const handleDateChange = (jalaliDate: string) => {
        setSelectedDate(jalaliDate);
        setSelectedStart('');
        setSubmitError('');
    };

    const handleSessionsChange = (next: number) => {
        setSessions(next);
        setSelectedStart('');
        setSubmitError('');
    };

    const handleSubmit = () => {
        if (!effectiveStart || !selectedDate) return;
        setSubmitError('');

        submitReservation(
            {
                facility: reservation.facilityId,
                date: selectedDate,
                startTime: effectiveStart,
                sessions,
                players,
            },
            {
                onSuccess: (response) => {
                    if (!response.paymentUrl) {
                        router.push(`/bookings/${response.reservation.id}/payment`);
                        return;
                    }
                    if (response.paymentUrl.startsWith('/')) {
                        router.push(response.paymentUrl);
                    } else {
                        window.location.assign(response.paymentUrl);
                    }
                },
                onError: (err) => {
                    setSubmitError(toBookingErrorMessage(err));
                },
            },
        );
    };

    return (
        <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
            <Card className="flex flex-col gap-2 p-4" radiusClassName="rounded-2xl">
                <h2 className="text-sm leading-5 font-bold text-foreground">
                    {reservation.facilityName}
                </h2>
                <p className="text-[11px] leading-4 text-foreground-muted">
                    {reservation.subtitle}
                </p>
            </Card>

            <Card className="flex flex-col gap-3 p-4" radiusClassName="rounded-2xl">
                <h3 className="text-xs leading-4 font-bold text-foreground">انتخاب تاریخ</h3>
                <div className="flex gap-2 overflow-x-auto pb-1">
                    {dateOptions.map((option) => {
                        const active = option.jalaliDate === selectedDate;
                        return (
                            <button
                                key={option.jalaliDate}
                                type="button"
                                aria-pressed={active}
                                onClick={() => handleDateChange(option.jalaliDate)}
                                className={`shrink-0 rounded-xl px-3 py-2 text-xs leading-4 font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                                    active
                                        ? 'bg-primary text-on-accent shadow-action'
                                        : 'bg-surface-muted text-foreground hover:bg-surface-high'
                                }`}
                            >
                                {option.label}
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-col gap-2.5 border-t border-surface-muted pt-3">
                    <CountStepper
                        label="تعداد سانس"
                        value={sessions}
                        min={1}
                        max={12}
                        unit="سانس"
                        onChange={handleSessionsChange}
                    />
                    <CountStepper
                        label="تعداد نفرات"
                        value={players}
                        min={1}
                        max={100}
                        unit="نفر"
                        onChange={(next) => {
                            setPlayers(next);
                            setSubmitError('');
                        }}
                    />
                </div>
            </Card>

            <Card className="flex flex-col gap-3 p-4" radiusClassName="rounded-2xl">
                <h3 className="text-xs leading-4 font-bold text-foreground">انتخاب ساعت خالی</h3>

                {isLoadingSlots ? (
                    <div className="flex items-center justify-center py-4">
                        <Spinner className="size-5 text-primary" />
                    </div>
                ) : isSlotsError || !availability ? (
                    <div className="flex flex-col items-center gap-2 py-2 text-center">
                        <p className="text-xs leading-5 text-error">
                            دریافت سانس‌های خالی با خطا مواجه شد.
                        </p>
                        <Button
                            type="button"
                            variant="soft"
                            size="sm"
                            onClick={() => refetchSlots()}
                        >
                            تلاش مجدد
                        </Button>
                    </div>
                ) : availability.slots.length === 0 ? (
                    <p className="py-2 text-center text-xs leading-5 text-foreground-muted">
                        سانس خالی برای این تاریخ ثبت نشده است.
                    </p>
                ) : (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                        {availability.slots.map((slot) => {
                            const selected = slot.start === effectiveStart;

                            if (!slot.available) {
                                return (
                                    <div
                                        key={slot.start}
                                        aria-disabled="true"
                                        className="flex shrink-0 flex-col items-center rounded-xl bg-surface-high/60 px-3 py-2 text-center opacity-50"
                                    >
                                        <span
                                            dir="ltr"
                                            className="text-xs leading-4 font-bold text-outline line-through"
                                        >
                                            {slot.start} - {slot.end}
                                        </span>
                                        <span className="mt-0.5 text-[10px] leading-3.5 text-outline">
                                            رزرو شد
                                        </span>
                                    </div>
                                );
                            }

                            return (
                                <button
                                    key={slot.start}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => {
                                        setSelectedStart(slot.start);
                                        setSubmitError('');
                                    }}
                                    className={`flex shrink-0 flex-col items-center rounded-xl px-3 py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                                        selected
                                            ? 'bg-primary text-on-accent shadow-action'
                                            : 'bg-surface-muted text-foreground hover:bg-surface-high'
                                    }`}
                                >
                                    <span dir="ltr" className="text-xs leading-4 font-bold">
                                        {slot.start} - {slot.end}
                                    </span>
                                    <span
                                        className={`mt-0.5 flex items-center gap-1 text-[10px] leading-3.5 ${
                                            selected ? 'text-primary-fixed' : 'text-primary'
                                        }`}
                                    >
                                        {selected ? (
                                            <MaskedIcon
                                                src="/assets/icons/bookings/check.svg"
                                                className="size-2.5"
                                            />
                                        ) : null}
                                        {formatToman(availability.totalPrice)} تومان
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </Card>

            <Card className="p-4" radiusClassName="rounded-2xl">
                <h2 className="text-sm leading-5 font-bold text-foreground">خلاصه پرداخت</h2>

                <div className="mt-3 flex flex-col gap-2 text-xs leading-5">
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-foreground-muted">مبلغ هر سانس</span>
                        <span className="font-medium text-foreground">
                            {formatToman(pricePerSession)} تومان
                        </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                        <span className="text-foreground-muted">تعداد سانس</span>
                        <span className="font-medium text-foreground">
                            {formatPersianNumber(sessions)} سانس
                        </span>
                    </div>

                    <div aria-hidden className="h-px bg-surface-muted" />

                    <div className="flex items-center justify-between gap-3">
                        <span className="font-bold text-foreground">مبلغ قابل پرداخت</span>
                        <span className="font-bold text-primary">
                            {formatToman(totalPrice)} تومان
                        </span>
                    </div>
                </div>
            </Card>

            {submitError ? (
                <p role="alert" className="text-xs leading-5 font-medium text-error">
                    {submitError}
                </p>
            ) : null}

            <div className="mt-auto flex flex-col gap-2">
                <Button
                    type="button"
                    disabled={!effectiveStart}
                    loading={isSubmitting}
                    onClick={handleSubmit}
                >
                    ادامه و پرداخت
                </Button>
                <LinkButton href={`/bookings/${reservation.id}`} prefetch={false} variant="soft">
                    انصراف
                </LinkButton>
            </div>
        </main>
    );
}

/** Client loader for `/bookings/[id]/rebook`. */
export function RebookScreen({ id }: { id: string }) {
    const authStatus = useBookingsAuthGuard();
    const { data, isLoading, isError, error, refetch } = useReservation(id);

    if (authStatus !== 'authenticated' || isLoading) {
        return (
            <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
                <BookingsLoadingState />
            </main>
        );
    }

    if (isError || !data) {
        return (
            <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
                <BookingsErrorState
                    message={error ? toBookingErrorMessage(error) : 'رزرو مورد نظر پیدا نشد.'}
                    onRetry={() => refetch()}
                />
            </main>
        );
    }

    return <RebookForm reservation={mapReservation(data)} />;
}
