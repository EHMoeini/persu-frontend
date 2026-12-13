'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type FormEvent } from 'react';

import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/link-button';
import { TextField } from '@/components/ui/text-field';
import { QUERY_KEYS } from '@/constants/query-keys.constant';
import { useAuthStore } from '@/stores/auth.store';
import { isHttpError } from '@/utils/http/http-core';

import { getMeProfile } from '../facility.client.endpoint';
import {
    useCreateFacilityReservation,
    useFooterInView,
    useUpdateMeProfile,
} from '../facility.hook';
import {
    MIN_PLAYERS,
    MIN_SESSIONS,
    buildWeekDays,
    clearBookingDraft,
    findWeekOffsetForDate,
    formatWeekRangeLabel,
    loadBookingDraft,
    mapFacilityDetail,
    saveBookingDraft,
    toFacilityBookingErrorMessage,
    toJalaliDateParam,
    toSelectedSlot,
} from '../facility.logic';
import type {
    IAvailabilitySlot,
    IFacilityProfileResponse,
    IFacilityUser,
    ISelectedSlot,
} from '../facility.models';
import { useFacilityAvailability, useFacilityDetail, useMeProfile } from '../facility.query';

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
    const router = useRouter();
    const queryClient = useQueryClient();
    const authStatus = useAuthStore((state) => state.status);

    const todayDate = useMemo(() => toJalaliDateParam(new Date()), []);
    const [initialDraft] = useState(() => loadBookingDraft(facilityId));
    const [weekOffset, setWeekOffset] = useState(() =>
        initialDraft ? findWeekOffsetForDate(initialDraft.date) : 0,
    );
    const [selectedDate, setSelectedDate] = useState(() => initialDraft?.date ?? todayDate);
    const [sessions, setSessions] = useState(() => initialDraft?.sessions ?? MIN_SESSIONS);
    const [players, setPlayers] = useState(() => initialDraft?.players ?? MIN_PLAYERS);
    const [selectedStartTime, setSelectedStartTime] = useState<string | null>(
        () => initialDraft?.startTime ?? null,
    );
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [isCheckingProfile, setIsCheckingProfile] = useState(false);
    const [isNameSheetOpen, setIsNameSheetOpen] = useState(false);
    const [nickNameInput, setNickNameInput] = useState('');
    const [nickNameError, setNickNameError] = useState<string | null>(null);

    const footerInView = useFooterInView();
    const detailQuery = useFacilityDetail(facilityId);
    const availabilityQuery = useFacilityAvailability(facilityId, selectedDate, sessions);
    const profileQuery = useMeProfile(authStatus === 'authenticated');
    const updateProfileMutation = useUpdateMeProfile();
    const createReservationMutation = useCreateFacilityReservation();

    const days = useMemo(() => buildWeekDays(weekOffset), [weekOffset]);
    const weekLabel = useMemo(() => formatWeekRangeLabel(days), [days]);

    const selection = useMemo<ISelectedSlot | null>(() => {
        const availability = availabilityQuery.data;
        if (!selectedStartTime || !availability || availability.date !== selectedDate) {
            return null;
        }
        const activeDay = days.find((day) => day.date === selectedDate);
        const slot = availability.slots.find(
            (item) => item.start === selectedStartTime && item.available,
        );
        if (!activeDay || !slot) return null;

        return toSelectedSlot(activeDay, slot, availability, players);
    }, [availabilityQuery.data, days, players, selectedDate, selectedStartTime]);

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
        setSelectedStartTime(null);
        setSubmitError(null);
    };

    const shiftWeek = (delta: number) => {
        const nextOffset = Math.max(0, weekOffset + delta);
        const nextDays = buildWeekDays(nextOffset);
        setWeekOffset(nextOffset);
        setSelectedDate(nextDays[0]?.date ?? todayDate);
        setSelectedStartTime(null);
        setSubmitError(null);
    };

    const selectSlot = (slot: IAvailabilitySlot) => {
        setSubmitError(null);
        setSelectedStartTime((current) => (current === slot.start ? null : slot.start));
    };

    const redirectToLoginWall = (activeSelection: ISelectedSlot) => {
        saveBookingDraft({
            facilityId: detailQuery.data!.id,
            date: activeSelection.date,
            startTime: activeSelection.startTime,
            sessions: activeSelection.sessions,
            players: activeSelection.players,
        });
        router.push(
            `/user-check?redirect=${encodeURIComponent(`/facilities/${detailQuery.data!.id}`)}`,
        );
    };

    const submitReservation = async (activeSelection: ISelectedSlot) => {
        if (!detailQuery.data) return;
        setSubmitError(null);

        try {
            const res = await createReservationMutation.mutateAsync({
                input: {
                    facility: detailQuery.data.id,
                    date: activeSelection.date,
                    startTime: activeSelection.startTime,
                    sessions: activeSelection.sessions,
                    players: activeSelection.players,
                },
                facilityFallback: {
                    id: detailQuery.data.id,
                    name: detailQuery.data.name,
                    type: detailQuery.data.type,
                    city: detailQuery.data.city,
                    picture: detailQuery.data.picture ?? detailQuery.data.image_url,
                    price: detailQuery.data.price,
                },
                endTime: activeSelection.endTime,
            });
            clearBookingDraft(detailQuery.data.id);
            router.push(`/bookings/${res.reservation.id}/payment`);
        } catch (error) {
            if (isHttpError(error) && error.status === 401) {
                redirectToLoginWall(activeSelection);
                return;
            }
            if (isHttpError(error) && error.status === 409) {
                setSelectedStartTime(null);
                void availabilityQuery.refetch();
            }
            setSubmitError(toFacilityBookingErrorMessage(error));
        }
    };

    const handleConfirmBooking = async () => {
        if (!selection || !detailQuery.data) return;
        if (
            isCheckingProfile ||
            updateProfileMutation.isPending ||
            createReservationMutation.isPending
        ) {
            return;
        }

        setSubmitError(null);

        if (useAuthStore.getState().status !== 'authenticated') {
            redirectToLoginWall(selection);
            return;
        }

        const cachedAuthUser = queryClient.getQueryData<IFacilityUser | null>(
            QUERY_KEYS.AUTH_SESSION,
        );
        const cachedProfile = queryClient.getQueryData<IFacilityProfileResponse>(
            QUERY_KEYS.PROFILE,
        );
        let nickName =
            profileQuery.data?.user.nickName?.trim() ||
            cachedProfile?.user.nickName?.trim() ||
            cachedAuthUser?.nickName?.trim() ||
            '';

        if (!nickName) {
            setIsCheckingProfile(true);
            try {
                const freshProfile = await queryClient.fetchQuery({
                    queryKey: QUERY_KEYS.PROFILE,
                    queryFn: getMeProfile,
                });
                queryClient.setQueryData(QUERY_KEYS.AUTH_SESSION, freshProfile.user);
                nickName = freshProfile.user.nickName?.trim() ?? '';
            } catch (error) {
                if (isHttpError(error) && error.status === 401) {
                    redirectToLoginWall(selection);
                    return;
                }
            } finally {
                setIsCheckingProfile(false);
            }
        }

        if (!nickName) {
            saveBookingDraft({
                facilityId: detailQuery.data.id,
                date: selection.date,
                startTime: selection.startTime,
                sessions: selection.sessions,
                players: selection.players,
            });
            setNickNameInput('');
            setNickNameError(null);
            setIsNameSheetOpen(true);
            return;
        }

        await submitReservation(selection);
    };

    const handleNameSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const trimmed = nickNameInput.trim();
        if (!trimmed) {
            setNickNameError('لطفاً نام و نام خانوادگی خود را وارد کنید.');
            return;
        }
        setNickNameError(null);

        try {
            await updateProfileMutation.mutateAsync(trimmed);
            setIsNameSheetOpen(false);
            if (selection) {
                await submitReservation(selection);
            }
        } catch (error) {
            if (isHttpError(error) && error.status === 401) {
                setIsNameSheetOpen(false);
                if (selection) redirectToLoginWall(selection);
                return;
            }
            setNickNameError('ذخیره نام ناموفق بود. لطفاً دوباره تلاش کنید.');
        }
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
                sessions={sessions}
                players={players}
                basePricePerSession={detail.pricing.amount}
                onSessionsChange={(next) => {
                    setSessions(next);
                    setSubmitError(null);
                }}
                onPlayersChange={(next) => {
                    setPlayers(next);
                    setSubmitError(null);
                }}
                availability={availabilityQuery.data}
                isLoading={availabilityQuery.isPending}
                isError={availabilityQuery.isError}
                onRetry={() => void availabilityQuery.refetch()}
                selectedSlotKey={selection?.key ?? null}
                onSelectSlot={selectSlot}
            />
            <FacilityBookingBar
                selection={selection}
                hidden={footerInView}
                isSubmitting={isCheckingProfile || createReservationMutation.isPending}
                errorMessage={submitError}
                onConfirm={() => void handleConfirmBooking()}
            />
            <BottomSheet
                open={isNameSheetOpen}
                onClose={() => setIsNameSheetOpen(false)}
                title="تکمیل نام و نام خانوادگی"
                dismissible={!updateProfileMutation.isPending}
            >
                <form
                    onSubmit={(event) => void handleNameSubmit(event)}
                    className="flex flex-col gap-4"
                >
                    <p className="text-xs leading-5 text-foreground-muted">
                        برای ثبت نهایی رزرو و صدور فاکتور، نام و نام خانوادگی خود را وارد کنید.
                    </p>
                    <TextField
                        label="نام و نام خانوادگی"
                        value={nickNameInput}
                        onValueChange={(value) => {
                            setNickNameInput(value);
                            if (nickNameError) setNickNameError(null);
                        }}
                        placeholder="مثلاً سارا محمدی"
                        maxLength={64}
                        required
                        autoFocus
                        autoComplete="name"
                        error={nickNameError}
                        disabled={updateProfileMutation.isPending}
                    />
                    <Button
                        type="submit"
                        variant="primary"
                        loading={updateProfileMutation.isPending}
                    >
                        ثبت و ادامه رزرو
                    </Button>
                </form>
            </BottomSheet>
        </div>
    );
}
