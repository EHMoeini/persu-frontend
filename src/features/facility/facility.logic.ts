import { toPersianDigits } from '@/utils/shared.util';

import type {
    IAvailabilityResponse,
    IAvailabilitySlot,
    IFacilityAmenity,
    IFacilityDetailResponse,
    IFacilityDetailView,
    IFacilityImage,
    IFacilitySpec,
    IJalaliDayOption,
    ISelectedSlot,
} from './facility.models';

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
    const urls = [raw.image_url, raw.picture]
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

/** Builds the sticky-bar summary from a selected Jalali day and availability slot. */
export function toSelectedSlot(
    day: IJalaliDayOption,
    slot: IAvailabilitySlot,
    availability: IAvailabilityResponse,
): ISelectedSlot {
    const dayLabel =
        day.badge === 'today'
            ? `امروز (${day.fullLabel})`
            : day.badge === 'tomorrow'
              ? `فردا (${day.fullLabel})`
              : day.fullLabel;

    return {
        key: toSlotKey(day.date, slot.start),
        dayLabel,
        time: `${slot.start} - ${slot.end}`,
        price: availability.totalPrice,
        durationMinutes: availability.durationMinutes,
    };
}
