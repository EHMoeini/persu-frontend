import { isHttpError } from '@/utils/http/http-core';
import { safeSessionStorage } from '@/utils/safe-storage.util';
import { toPersianDigits } from '@/utils/shared.util';

import type {
    IAvailabilityResponse,
    IAvailabilitySlot,
    IBookingDraft,
    IFacilityAmenity,
    IFacilityDetailResponse,
    IFacilityDetailView,
    IFacilityImage,
    IFacilitySpec,
    IJalaliDayOption,
    ISelectedSlot,
} from './facility.models';

export const MIN_SESSIONS = 1;
export const MAX_SESSIONS = 12;
export const MIN_PLAYERS = 1;
export const MAX_PLAYERS = 100;
export const BOOKING_DRAFT_STORAGE_KEY = 'persu.booking.draft.v1';

const RESERVATION_TIMEZONE = 'Asia/Tehran';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const JALALI_NUMERIC_FORMATTER = new Intl.DateTimeFormat('en-US-u-ca-persian', {
    timeZone: RESERVATION_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

const PERSIAN_WEEKDAY_FORMATTER = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    timeZone: RESERVATION_TIMEZONE,
    weekday: 'long',
});

const PERSIAN_DAY_MONTH_FORMATTER = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    timeZone: RESERVATION_TIMEZONE,
    day: 'numeric',
    month: 'long',
});

const PERSIAN_YEAR_FORMATTER = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    timeZone: RESERVATION_TIMEZONE,
    year: 'numeric',
});

const AMENITY_ICON_RULES: readonly {
    keywords: readonly string[];
    icon: string;
    iconClassName: string;
    masked?: boolean;
}[] = [
    {
        keywords: ['locker', 'shower', 'رختکن', 'دوش'],
        icon: '/assets/icons/facility/amenity-locker.svg',
        iconClassName: 'h-[15px] w-[11.667px]',
    },
    {
        keywords: ['parking', 'پارکینگ'],
        icon: '/assets/icons/facility/amenity-parking.svg',
        iconClassName: 'h-[15px] w-[10.833px]',
    },
    {
        keywords: ['racket', 'rental', 'equipment', 'راکت', 'اجاره', 'توپ'],
        icon: '/assets/icons/facility/amenity-racket.svg',
        iconClassName: 'h-[18.389px] w-[16.667px]',
    },
    {
        keywords: ['cafe', 'buffet', 'کافه', 'بوفه'],
        icon: '/assets/icons/facility/amenity-cafe.svg',
        iconClassName: 'size-[15px]',
    },
    {
        keywords: ['coach', 'trainer', 'مربی'],
        icon: '/assets/icons/facility/amenity-coach.svg',
        iconClassName: 'h-2.5 w-[16.667px]',
    },
    {
        keywords: ['wifi', 'wi-fi', 'internet', 'اینترنت', 'وای‌فای'],
        icon: '/assets/icons/facility/amenity-wifi.svg',
        iconClassName: 'h-[14.167px] w-5',
    },
];

const DEFAULT_AMENITY_ICON = {
    icon: '/assets/icons/facility/check-circle.svg',
    iconClassName: 'size-[15px]',
    masked: true,
};

/** Composite identifier for a Time Slot on a Jalali date. */
export function toSlotKey(date: string, start: string): string {
    return `${date}:${start}`;
}

/** Formats a Date as Jalali `YYYY-MM-DD` in the reservation timezone (`Asia/Tehran`). */
export function toJalaliDateParam(date: Date): string {
    const parts = JALALI_NUMERIC_FORMATTER.formatToParts(date);
    const get = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((part) => part.type === type)?.value ?? '';

    const year = get('year').replace(/\D/g, '');
    const month = get('month').replace(/\D/g, '').padStart(2, '0');
    const day = get('day').replace(/\D/g, '').padStart(2, '0');

    return `${year}-${month}-${day}`;
}

/** Builds 7 consecutive Jalali days starting at `today + weekOffset * 7`. */
export function buildWeekDays(weekOffset: number, now = new Date()): IJalaliDayOption[] {
    const safeOffset = Math.max(0, weekOffset);
    const startMs = now.getTime() + safeOffset * 7 * ONE_DAY_MS;

    return Array.from({ length: 7 }, (_, index) => {
        const target = new Date(startMs + index * ONE_DAY_MS);
        const weekdayLabel = PERSIAN_WEEKDAY_FORMATTER.format(target);
        const shortDateLabel = PERSIAN_DAY_MONTH_FORMATTER.format(target);

        return {
            date: toJalaliDateParam(target),
            weekdayLabel,
            shortDateLabel,
            fullLabel: `${weekdayLabel} ${shortDateLabel}`,
            badge:
                safeOffset === 0
                    ? index === 0
                        ? 'today'
                        : index === 1
                          ? 'tomorrow'
                          : undefined
                    : undefined,
        };
    });
}

/** Readable week range header from the first and last day of a 7-day window. */
export function formatWeekRangeLabel(days: readonly IJalaliDayOption[]): string {
    if (days.length === 0) return '';

    const first = days[0];
    const last = days[days.length - 1];
    const yearMatch = first.date.split('-')[0];
    const yearLabel = yearMatch
        ? toPersianDigits(yearMatch)
        : PERSIAN_YEAR_FORMATTER.format(new Date());

    return `${first.fullLabel} تا ${last.fullLabel} ${yearLabel}`;
}

function buildGallery(raw: IFacilityDetailResponse): IFacilityImage[] {
    const urls = [raw.image_url, raw.picture, ...(raw.images ?? [])]
        .map((url) => url?.trim() ?? '')
        .filter((url) => url.length > 0);

    return [...new Set(urls)].map((src, index) => ({
        id: `image-${index}`,
        src,
        alt: raw.name,
    }));
}

function buildAddress(raw: IFacilityDetailResponse): string {
    const direct = raw.address?.trim();
    if (direct) return direct;

    const parts = [raw.province, raw.city, raw.district, raw.location]
        .map((part) => part?.trim() ?? '')
        .filter((part) => part.length > 0);

    return [...new Set(parts)].join('، ');
}

function parseSports(sports: unknown): string[] {
    if (Array.isArray(sports)) {
        return sports
            .map((item) => (typeof item === 'string' ? item.trim() : ''))
            .filter((item) => item.length > 0);
    }
    if (typeof sports === 'string' && sports.trim()) {
        return sports
            .split(/[,،]/)
            .map((item) => item.trim())
            .filter((item) => item.length > 0);
    }
    if (sports && typeof sports === 'object') {
        return Object.entries(sports as Record<string, unknown>)
            .filter(([, value]) => Boolean(value))
            .map(([key, value]) =>
                typeof value === 'string' && value.trim() ? value.trim() : key.trim(),
            )
            .filter((item) => item.length > 0);
    }
    return [];
}

function resolveAmenityIcon(label: string) {
    const normalized = label.toLowerCase();
    return (
        AMENITY_ICON_RULES.find((rule) =>
            rule.keywords.some((keyword) => normalized.includes(keyword)),
        ) ?? DEFAULT_AMENITY_ICON
    );
}

function parseAmenities(amenities: unknown): IFacilityAmenity[] {
    const entries: { id: string; title: string; detail?: string }[] = [];

    if (Array.isArray(amenities)) {
        amenities.forEach((item, index) => {
            if (typeof item === 'string' && item.trim()) {
                entries.push({ id: `amenity-${index}`, title: item.trim() });
            } else if (item && typeof item === 'object') {
                const record = item as Record<string, unknown>;
                const title = [record.title, record.name, record.label].find(
                    (value): value is string =>
                        typeof value === 'string' && value.trim().length > 0,
                );
                if (!title) return;
                const detail = [record.detail, record.description].find(
                    (value): value is string =>
                        typeof value === 'string' && value.trim().length > 0,
                );
                entries.push({
                    id: `amenity-${index}`,
                    title: title.trim(),
                    detail: detail?.trim(),
                });
            }
        });
    } else if (amenities && typeof amenities === 'object') {
        Object.entries(amenities as Record<string, unknown>).forEach(([key, value]) => {
            if (!value) return;
            const title = typeof value === 'string' && value.trim() ? value.trim() : key.trim();
            if (!title) return;
            entries.push({ id: `amenity-${key}`, title });
        });
    }

    return entries.map((entry) => {
        const iconSpec = resolveAmenityIcon(`${entry.id} ${entry.title}`);
        return {
            id: entry.id,
            title: entry.title,
            detail: entry.detail,
            icon: iconSpec.icon,
            iconClassName: iconSpec.iconClassName,
            masked: iconSpec.masked,
        };
    });
}

function buildSpecs(raw: IFacilityDetailResponse, sports: readonly string[]): IFacilitySpec[] {
    const specs: IFacilitySpec[] = [];

    if (raw.opening_hours?.trim()) {
        specs.push({
            id: 'hours',
            label: `ساعات کاری: ${toPersianDigits(raw.opening_hours.trim())}`,
            icon: '/assets/icons/clock.svg',
            iconClassName: 'size-[11.667px]',
        });
    }

    if (sports.length > 0) {
        specs.push({
            id: 'sports',
            label: sports.join('، '),
            icon: '/assets/icons/search/court.svg',
            iconClassName: 'size-[11.667px]',
        });
    }

    if (raw.gender?.trim()) {
        specs.push({
            id: 'gender',
            label: raw.gender.trim(),
            icon: '/assets/icons/facility/week-info.svg',
            iconClassName: 'size-[11.667px]',
        });
    }

    if (raw.phone?.trim()) {
        specs.push({
            id: 'phone',
            label: toPersianDigits(raw.phone.trim()),
            icon: '/assets/icons/facility/check-circle.svg',
            iconClassName: 'size-[11.667px]',
            masked: true,
        });
    }

    return specs;
}

/** Maps the wire `FacilityDetail` payload into the detail screen view model. */
export function mapFacilityDetail(raw: IFacilityDetailResponse): IFacilityDetailView {
    const sports = parseSports(raw.sports);
    const hasCoords =
        typeof raw.latitude === 'number' &&
        typeof raw.longitude === 'number' &&
        Number.isFinite(raw.latitude) &&
        Number.isFinite(raw.longitude);

    return {
        id: raw.id,
        name: raw.name,
        address: buildAddress(raw),
        mapHref: hasCoords ? `https://maps.google.com/?q=${raw.latitude},${raw.longitude}` : null,
        rating: raw.rating,
        ratingCount: raw.rating_count ?? 0,
        hasAvailability: raw.availability ?? true,
        sportLabel: raw.type?.trim() || raw.category?.trim() || sports[0] || '',
        specs: buildSpecs(raw, sports),
        description: raw.description?.trim() ?? '',
        amenities: parseAmenities(raw.amenities),
        pricing: {
            amount: raw.price,
            display: raw.price_display?.trim() || undefined,
            unit: 'تومان / سانس ۱ ساعته',
        },
        gallery: buildGallery(raw),
    };
}

/** Clamps consecutive session count to OpenAPI limits (`1..12`). */
export function clampSessions(value: number): number {
    if (!Number.isFinite(value)) return MIN_SESSIONS;
    return Math.max(MIN_SESSIONS, Math.min(MAX_SESSIONS, Math.floor(value)));
}

/** Clamps player count to OpenAPI limits (`1..100`). */
export function clampPlayers(value: number): number {
    if (!Number.isFinite(value)) return MIN_PLAYERS;
    return Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Math.floor(value)));
}

/** Builds the sticky-bar summary from a selected Jalali day and availability slot. */
export function toSelectedSlot(
    day: IJalaliDayOption,
    slot: IAvailabilitySlot,
    availability: IAvailabilityResponse,
    players = MIN_PLAYERS,
): ISelectedSlot {
    const dayLabel =
        day.badge === 'today'
            ? `امروز (${day.fullLabel})`
            : day.badge === 'tomorrow'
              ? `فردا (${day.fullLabel})`
              : day.fullLabel;

    return {
        key: toSlotKey(day.date, slot.start),
        date: day.date,
        startTime: slot.start,
        endTime: slot.end,
        dayLabel,
        time: `${slot.start} - ${slot.end}`,
        sessions: clampSessions(availability.sessions),
        players: clampPlayers(players),
        price: availability.totalPrice,
        durationMinutes: availability.durationMinutes,
    };
}

/** Finds the 7-day week offset containing `jalaliDate`, or `0` if outside the window. */
export function findWeekOffsetForDate(jalaliDate: string, now = new Date(), maxWeeks = 12): number {
    for (let offset = 0; offset <= maxWeeks; offset += 1) {
        if (buildWeekDays(offset, now).some((day) => day.date === jalaliDate)) {
            return offset;
        }
    }
    return 0;
}

/** Parses and validates a serialized booking draft for the given facility ID. */
export function parseBookingDraft(raw: string | null, facilityId: string): IBookingDraft | null {
    if (!raw || !facilityId) return null;

    try {
        const parsed = JSON.parse(raw) as Partial<IBookingDraft> | null;
        if (!parsed || typeof parsed !== 'object') return null;
        if (parsed.facilityId !== facilityId) return null;
        if (typeof parsed.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(parsed.date)) {
            return null;
        }
        if (
            typeof parsed.startTime !== 'string' ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(parsed.startTime)
        ) {
            return null;
        }

        return {
            facilityId,
            date: parsed.date,
            startTime: parsed.startTime,
            sessions: clampSessions(Number(parsed.sessions)),
            players: clampPlayers(Number(parsed.players)),
        };
    } catch {
        return null;
    }
}

export function getBookingDraftStorageKey(facilityId: string): string {
    return `${BOOKING_DRAFT_STORAGE_KEY}.${facilityId}`;
}

export function loadBookingDraft(facilityId: string): IBookingDraft | null {
    return parseBookingDraft(
        safeSessionStorage.getItem(getBookingDraftStorageKey(facilityId)),
        facilityId,
    );
}

export function saveBookingDraft(draft: IBookingDraft): void {
    safeSessionStorage.setItem(
        getBookingDraftStorageKey(draft.facilityId),
        JSON.stringify({
            facilityId: draft.facilityId,
            date: draft.date,
            startTime: draft.startTime,
            sessions: clampSessions(draft.sessions),
            players: clampPlayers(draft.players),
        }),
    );
}

export function clearBookingDraft(facilityId: string): void {
    safeSessionStorage.removeItem(getBookingDraftStorageKey(facilityId));
}

/** Maps booking/profile HTTP errors into user-facing Persian messages. */
export function toFacilityBookingErrorMessage(error: unknown): string {
    if (isHttpError(error)) {
        if (error.code === 'slot_unavailable' || error.status === 409) {
            return 'این سانس هم‌اکنون رزرو شده است. لطفاً سانس دیگری انتخاب کنید.';
        }
        if (error.code === 'facility_unavailable') {
            return 'این مجموعه در حال حاضر امکان رزرو ندارد.';
        }
        if (error.code === 'payment_gateway_unavailable' || error.status === 502) {
            return 'درگاه پرداخت موقتاً در دسترس نیست. لطفاً کمی بعد دوباره تلاش کنید.';
        }
        if (error.code === 'invalid_booking' || error.status === 400) {
            return 'اطلاعات زمان‌بندی یا تعداد نفرات معتبر نیست.';
        }
        if (error.status === 401) {
            return 'نشست کاربری شما منقضی شده است. لطفاً دوباره وارد شوید.';
        }
        if (error.status === 429) {
            return 'تعداد درخواست‌ها زیاد است. لطفاً چند لحظه بعد تلاش کنید.';
        }
    }

    return 'ثبت رزرو انجام نشد. لطفاً دوباره تلاش کنید.';
}
