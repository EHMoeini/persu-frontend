import type {
    IRebookDateOption,
    IReservation,
    IReservationCounts,
    IReservationWire,
    TPaymentStatus,
    TReservationRange,
    TReservationStatus,
} from './bookings.models';

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const NUMBER_FORMATTER = new Intl.NumberFormat('en-US');
const DAY_IN_MS = 86_400_000;
const TEHRAN_TIME_ZONE = 'Asia/Tehran';

const RESERVATION_DATE_FORMATTER = new Intl.DateTimeFormat('fa-IR', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
});

const JALALI_PARTS_FORMATTER = new Intl.DateTimeFormat('en-US-u-ca-persian', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: TEHRAN_TIME_ZONE,
});

const JALALI_CHIP_LABEL_FORMATTER = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: TEHRAN_TIME_ZONE,
});

const JALALI_FULL_DATE_FORMATTER = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
});

const TEHRAN_GREGORIAN_FORMATTER = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: TEHRAN_TIME_ZONE,
});

export type TReservationRangeOption = {
    id: TReservationRange;
    label: string;
    /** Upper bound, in days, of the window; `Infinity` for «همه». */
    maxDays: number;
};

/** Ordered for RTL: the first option sits at the inline start (right). */
export const RESERVATION_RANGE_OPTIONS: readonly TReservationRangeOption[] = [
    { id: 'week', label: 'هفته اخیر', maxDays: 7 },
    { id: 'month', label: 'ماه اخیر', maxDays: 30 },
    { id: 'year', label: 'سال اخیر', maxDays: 365 },
    { id: 'all', label: 'همه', maxDays: Number.POSITIVE_INFINITY },
];

export const DEFAULT_RESERVATION_RANGE: TReservationRange = 'month';

type TSportMeta = {
    icon: string;
    iconClassName: string;
    tagClassName: string;
    keywords: readonly string[];
};

const DEFAULT_SPORT_META: Omit<TSportMeta, 'keywords'> = {
    icon: '/assets/icons/landing/sport-paddle.svg',
    iconClassName: 'h-[14.712px] w-[13.333px]',
    tagClassName: 'bg-primary',
};

const SPORT_META_LIST: readonly TSportMeta[] = [
    {
        icon: '/assets/icons/landing/sport-paddle.svg',
        iconClassName: 'h-[14.712px] w-[13.333px]',
        tagClassName: 'bg-primary',
        keywords: ['پدل', 'تنیس', 'padel', 'tennis', 'racket'],
    },
    {
        icon: '/assets/icons/landing/sport-football.svg',
        iconClassName: 'size-[13.333px]',
        tagClassName: 'bg-primary',
        keywords: ['فوتبال', 'فوتسال', 'چمن', 'football', 'futsal', 'soccer'],
    },
    {
        icon: '/assets/icons/landing/sport-basketball.svg',
        iconClassName: 'size-[13.333px]',
        tagClassName: 'bg-secondary',
        keywords: ['بسکتبال', 'basketball'],
    },
    {
        icon: '/assets/icons/landing/sport-pool.svg',
        iconClassName: 'h-3 w-[13.333px]',
        tagClassName: 'bg-tertiary',
        keywords: ['شنا', 'استخر', 'آبی', 'pool', 'swim'],
    },
];

function resolveSportMeta(facilityType?: string): Omit<TSportMeta, 'keywords'> {
    if (!facilityType) return DEFAULT_SPORT_META;

    const normalized = facilityType.toLowerCase();
    const match = SPORT_META_LIST.find((item) =>
        item.keywords.some((keyword) => normalized.includes(keyword)),
    );

    return match ?? DEFAULT_SPORT_META;
}

/** Maps a wire reservation object into the display shape used across bookings UI. */
export function mapReservation(wire: IReservationWire): IReservation {
    const sportMeta = resolveSportMeta(wire.facility.type);
    const sportLabel = wire.facility.type?.trim() || 'ورزشی';
    const slotCountText = `${formatPersianNumber(wire.sessions)} سانس`;
    const subtitleParts = [
        wire.facility.type?.trim(),
        wire.facility.city?.trim(),
        slotCountText,
    ].filter((part): part is string => Boolean(part));

    return {
        id: wire.id,
        facilityId: wire.facility.id,
        facilityName: wire.facility.name,
        facilityCity: wire.facility.city?.trim() || undefined,
        subtitle: subtitleParts.join(' • '),
        sportLabel,
        sportIcon: sportMeta.icon,
        sportIconClassName: sportMeta.iconClassName,
        sportTagClassName: sportMeta.tagClassName,
        date: wire.gregorianDate,
        jalaliDate: wire.date,
        timeLabel: `${toPersianDigits(wire.startTime)} تا ${toPersianDigits(wire.endTime)}`,
        sessions: wire.sessions,
        players: wire.players,
        pricePerSession: wire.pricePerSession,
        price: wire.totalPrice,
        status: wire.status,
        canCancel: wire.canCancel,
        paymentId: wire.paymentId,
        paymentStatus: wire.paymentStatus,
        cancellationReason: wire.cancellationReason ?? '',
        image: wire.facility.picture || undefined,
        imageAlt: wire.facility.name,
    };
}

/** Newest slot first. */
export function sortReservationsByDate(reservations: readonly IReservation[]): IReservation[] {
    return [...reservations].sort((a, b) => {
        const byDate = b.date.localeCompare(a.date);
        return byDate !== 0 ? byDate : b.timeLabel.localeCompare(a.timeLabel);
    });
}

/** Keeps the reservations whose slot falls inside the selected history window, newest first. */
export function filterReservations(
    reservations: readonly IReservation[],
    range: TReservationRange,
    today = todayIsoDate(),
): IReservation[] {
    const option = RESERVATION_RANGE_OPTIONS.find((item) => item.id === range);
    const maxDays = option?.maxDays ?? Number.POSITIVE_INFINITY;

    return sortReservationsByDate(
        reservations.filter((reservation) => daysSince(reservation.date, today) <= maxDays),
    );
}

/** Buckets the 5 API statuses into the 3 summary card tiles. */
export function countReservations(reservations: readonly IReservation[]): IReservationCounts {
    return reservations.reduce<IReservationCounts>(
        (counts, reservation) => {
            counts.total += 1;

            if (reservation.status === 'confirmed' || reservation.status === 'pending_payment') {
                counts.active += 1;
            } else if (reservation.status === 'completed') {
                counts.completed += 1;
            } else {
                counts.cancelled += 1;
            }

            return counts;
        },
        { total: 0, active: 0, completed: 0, cancelled: 0 },
    );
}

export function todayIsoDate(now = new Date()): string {
    return TEHRAN_GREGORIAN_FORMATTER.format(now);
}

function toJalaliIsoDate(date: Date): string {
    const parts = JALALI_PARTS_FORMATTER.formatToParts(date);
    const year = parts.find((part) => part.type === 'year')?.value ?? '';
    const month = parts.find((part) => part.type === 'month')?.value ?? '';
    const day = parts.find((part) => part.type === 'day')?.value ?? '';

    return `${year}-${month}-${day}`;
}

/** Generates upcoming Jalali date choices (`YYYY-MM-DD`) starting from `referenceDate`. */
export function buildRebookDateOptions(days = 7, referenceDate = new Date()): IRebookDateOption[] {
    return Array.from({ length: days }, (_, offset) => {
        const instant = new Date(referenceDate.getTime() + offset * DAY_IN_MS);

        return {
            jalaliDate: toJalaliIsoDate(instant),
            label:
                offset === 0
                    ? 'امروز'
                    : offset === 1
                      ? 'فردا'
                      : toPersianDigits(JALALI_CHIP_LABEL_FORMATTER.format(instant)),
        };
    });
}

export function formatShortReservationId(id: string): string {
    return id.slice(0, 8).toUpperCase();
}

/** Readable reservation tracking code (`PRS-XXXXXX`) for confirmation receipts. */
export function formatReservationTrackingCode(id: string): string {
    const stripped = id.replace(/^mock-res-/i, '').replace(/[^a-zA-Z0-9]/g, '');
    const suffix = (stripped || id).slice(0, 6).toUpperCase();

    return `PRS-${suffix}`;
}

/** UTC midnight for an ISO calendar date, so DST never shifts day counts. */
function toUtcTime(isoDate: string): number {
    const [year, month, day] = isoDate.split('-').map(Number);

    return Date.UTC(year, month - 1, day);
}

/** Whole days from `today` to the slot date; negative means upcoming. */
function daysSince(date: string, today: string): number {
    return Math.round((toUtcTime(today) - toUtcTime(date)) / DAY_IN_MS);
}

function relativeDateLabel(days: number): string {
    if (days === 0) return 'امروز';

    const elapsed = Math.abs(days);
    const unit = elapsed < 7 ? 'روز' : elapsed < 30 ? 'هفته' : elapsed < 365 ? 'ماه' : 'سال';
    const count =
        elapsed < 7
            ? elapsed
            : elapsed < 30
              ? Math.floor(elapsed / 7)
              : elapsed < 365
                ? Math.round(elapsed / 30)
                : Math.round(elapsed / 365);

    return `${formatPersianNumber(Math.max(1, count))} ${unit} ${days > 0 ? 'پیش' : 'بعد'}`;
}

/** «۱۴ آبان (امروز)» — the slot date followed by its distance from today. */
export function formatReservationDate(date: string, today = todayIsoDate()): string {
    const dateLabel = toPersianDigits(RESERVATION_DATE_FORMATTER.format(new Date(toUtcTime(date))));

    return `${dateLabel} (${relativeDateLabel(daysSince(date, today))})`;
}

/** Full Jalali date with weekday and year, e.g. «یکشنبه ۲۳ آذر ۱۴۰۵». */
export function formatFullJalaliDate(date: string): string {
    const utcTime = toUtcTime(date);
    if (Number.isNaN(utcTime)) return toPersianDigits(date);

    return toPersianDigits(JALALI_FULL_DATE_FORMATTER.format(new Date(utcTime)));
}

/** Renders Latin digits as Persian digits. Pure. */
export function toPersianDigits(value: string): string {
    return value.replace(/[0-9]/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
}

/** Latin grouping (۱,۴۵۰,۰۰۰) + Persian digits. */
export function formatPersianNumber(value: number): string {
    return toPersianDigits(NUMBER_FORMATTER.format(value));
}

/** Price in تومان, grouped and localized: «۵۸۰,۰۰۰». */
export function formatToman(amount: number): string {
    return formatPersianNumber(amount);
}

export function reservationStatusLabel(status: TReservationStatus): string {
    switch (status) {
        case 'pending_payment':
            return 'در انتظار پرداخت';
        case 'confirmed':
            return 'رزروشده';
        case 'completed':
            return 'تکمیل شده';
        case 'cancelled':
            return 'لغو شده';
        case 'expired':
            return 'منقضی‌شده';
    }
}

export function paymentStatusLabel(status: TPaymentStatus | string | null | undefined): string {
    switch (status) {
        case 'initiated':
            return 'در انتظار پرداخت';
        case 'paid':
            return 'پرداخت‌شده';
        case 'failed':
            return 'ناموفق';
        case 'cancelled':
            return 'لغو شده';
        case 'expired':
            return 'منقضی‌شده';
        default:
            return 'نامشخص';
    }
}

const BOOKING_ERROR_MESSAGES: Record<string, string> = {
    slot_unavailable: 'این سانس در حال حاضر پر شده است. لطفاً ساعت دیگری انتخاب کنید.',
    facility_unavailable: 'این مجموعه در حال حاضر امکان رزرو ندارد.',
    invalid_booking: 'اطلاعات زمان یا تعداد نفرات معتبر نیست.',
    validation_error: 'اطلاعات واردشده معتبر نیست.',
    reservation_not_cancellable: 'این رزرو دیگر قابل لغو نیست.',
    payment_not_payable: 'این پرداخت دیگر قابل انجام نیست.',
    payment_expired: 'مهلت پرداخت این رزرو به پایان رسیده است.',
    payment_gateway_unavailable:
        'درگاه پرداخت بانکی در حال حاضر در دسترس نیست. لطفاً کمی بعد دوباره تلاش کنید.',
    payment_verification_unavailable:
        'امکان استعلام و تایید پرداخت از درگاه وجود ندارد. لطفاً کمی بعد دوباره بررسی کنید.',
    forbidden: 'دسترسی به این رزرو مجاز نیست.',
};

/** Maps API error codes/statuses to user-facing Persian messages. Pure. */
export function getBookingErrorMessage(code?: string, status?: number): string {
    if (code && BOOKING_ERROR_MESSAGES[code]) {
        return BOOKING_ERROR_MESSAGES[code];
    }
    if (status === 404) return 'رزرو مورد نظر پیدا نشد.';
    if (status === 409) return 'امکان انجام این عملیات در وضعیت فعلی وجود ندارد.';
    if (status === 502) {
        return 'درگاه پرداخت در حال حاضر در دسترس نیست. لطفاً کمی بعد دوباره تلاش کنید.';
    }
    return 'خطا در برقراری ارتباط با سرور. لطفاً دوباره تلاش کنید.';
}

/** Extracts the `page` query parameter from a DRF `next` pagination URL. Pure. */
export function extractNextPageNumber(nextUrl: string | null): number | undefined {
    if (!nextUrl) return undefined;
    try {
        const parsed = new URL(nextUrl, 'https://placeholder.local');
        const page = Number(parsed.searchParams.get('page'));
        return Number.isInteger(page) && page > 0 ? page : undefined;
    } catch {
        return undefined;
    }
}

export interface IPaymentReturnParams {
    isGatewayReturn: boolean;
    reservationId: string | null;
    paymentId: string | null;
    status: string | null;
    authority: string | null;
    isFailureStatus: boolean;
}

/** Parses payment result/callback query params on `/payment` and `/bookings/[id]/payment`. Pure. */
export function parsePaymentReturnParams(
    searchParams: Pick<URLSearchParams, 'get'>,
): IPaymentReturnParams {
    const reservationId =
        (searchParams.get('reservation_id') ?? searchParams.get('reservationId') ?? '').trim() ||
        null;
    const paymentId =
        (searchParams.get('payment_id') ?? searchParams.get('paymentId') ?? '').trim() || null;
    const authority =
        (searchParams.get('Authority') ?? searchParams.get('authority') ?? '').trim() || null;
    const status =
        (searchParams.get('status') ?? searchParams.get('Status') ?? '').trim().toLowerCase() ||
        null;

    return {
        isGatewayReturn: Boolean(reservationId || paymentId || authority || status),
        reservationId,
        paymentId,
        status,
        authority,
        isFailureStatus:
            status === 'failed' ||
            status === 'cancelled' ||
            status === 'expired' ||
            status === 'nok',
    };
}
