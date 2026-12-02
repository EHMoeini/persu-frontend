import type {
    IReservation,
    IReservationCounts,
    TReservationRange,
    TReservationStatus,
} from './bookings.models';

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const NUMBER_FORMATTER = new Intl.NumberFormat('en-US');
const DAY_IN_MS = 86_400_000;

/** The frame's "today" (۱۴ آبان ۱۴۰۳); the mocked history is relative to it. */
const MOCK_TODAY = '2024-11-04';

const RESERVATION_DATE_FORMATTER = new Intl.DateTimeFormat('fa-IR', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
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

/**
 * Static reservation history. The bookings API does not exist yet, so this
 * mirrors the design frame the same way the wallet and profile menu do.
 */
export const RESERVATIONS_MOCK: readonly IReservation[] = [
    {
        id: 'padel-spin-niavaran',
        code: 'PRS-1403-1024',
        facilityName: 'باشگاه بین‌المللی پدل اسپین نیاوران',
        courtLabel: 'کورت شماره ۱ شیشه‌ای • استاندارد جهانی',
        sportLabel: 'پدل',
        sportIcon: '/assets/icons/landing/sport-paddle.svg',
        sportIconClassName: 'h-[14.712px] w-[13.333px]',
        sportTagClassName: 'bg-primary',
        date: '2024-11-04',
        timeLabel: '۱۸:۳۰ تا ۲۰:۰۰',
        price: 580_000,
        status: 'active',
        image: '/assets/images/search/venue-padel.png',
        imageAlt: 'کورت پدل باشگاه اسپین نیاوران',
    },
    {
        id: 'tennis-enghelab',
        code: 'PRS-1403-0987',
        facilityName: 'آکادمی بین‌المللی تنیس انقلاب',
        courtLabel: 'زمین خاکی شماره ۴ (مرکزی)',
        sportLabel: 'تنیس',
        sportIcon: '/assets/icons/landing/sport-paddle.svg',
        sportIconClassName: 'h-[14.712px] w-[13.333px]',
        sportTagClassName: 'bg-secondary',
        date: '2024-11-01',
        timeLabel: '۱۶:۰۰ تا ۱۷:۳۰',
        price: 450_000,
        status: 'completed',
        image: '/assets/images/search/venue-tennis.png',
        imageAlt: 'زمین تنیس آکادمی انقلاب',
    },
    {
        id: 'olympic-pool',
        code: 'PRS-1403-0951',
        facilityName: 'مجموعه آبی و استخر المپیک',
        courtLabel: 'لاین ۵ اختصاصی • سانس آزاد و سونا',
        sportLabel: 'شنا',
        sportIcon: '/assets/icons/landing/sport-pool.svg',
        sportIconClassName: 'h-3 w-[13.333px]',
        sportTagClassName: 'bg-tertiary',
        date: '2024-11-02',
        timeLabel: '۲۰:۰۰ تا ۲۱:۳۰',
        price: 320_000,
        status: 'completed',
        imageAlt: 'استخر مجموعه آبی المپیک',
    },
    {
        id: 'futsal-shahrak-gharb',
        code: 'PRS-1403-0874',
        facilityName: 'سالن فوتسال و بسکتبال شهرک غرب',
        courtLabel: 'سالن سرپوشیده پارکت درجه یک',
        sportLabel: 'فوتسال',
        sportIcon: '/assets/icons/landing/sport-football.svg',
        sportIconClassName: 'size-[13.333px]',
        sportTagClassName: 'bg-primary',
        date: '2024-10-10',
        timeLabel: '۲۱:۰۰ تا ۲۲:۳۰',
        price: 620_000,
        status: 'completed',
        image: '/assets/images/search/venue-futsal.png',
        imageAlt: 'سالن فوتسال شهرک غرب',
    },
    {
        id: 'basketball-azadi',
        code: 'PRS-1403-0612',
        facilityName: 'سالن بسکتبال مجموعه ورزشی آزادی',
        courtLabel: 'سالن اصلی • پارکت استاندارد',
        sportLabel: 'بسکتبال',
        sportIcon: '/assets/icons/landing/sport-basketball.svg',
        sportIconClassName: 'size-[13.333px]',
        sportTagClassName: 'bg-primary',
        date: '2024-09-25',
        timeLabel: '۱۹:۳۰ تا ۲۱:۰۰',
        price: 380_000,
        status: 'cancelled',
        image: '/assets/images/search/venue-futsal.png',
        imageAlt: 'سالن بسکتبال مجموعه آزادی',
    },
];

/** Newest slot first; added reservations fall into place automatically. */
export function sortReservationsByDate(reservations: readonly IReservation[]): IReservation[] {
    return [...reservations].sort((a, b) => b.date.localeCompare(a.date));
}

/** Keeps the reservations whose slot falls inside the selected history window, newest first. */
export function filterReservations(
    reservations: readonly IReservation[],
    range: TReservationRange,
): IReservation[] {
    const option = RESERVATION_RANGE_OPTIONS.find((item) => item.id === range);
    const maxDays = option?.maxDays ?? Number.POSITIVE_INFINITY;

    return sortReservationsByDate(
        reservations.filter((reservation) => daysSince(reservation.date) <= maxDays),
    );
}

/** Totals for the summary card, derived from the visible list. */
export function countReservations(reservations: readonly IReservation[]): IReservationCounts {
    return reservations.reduce<IReservationCounts>(
        (counts, reservation) => {
            counts.total += 1;

            if (reservation.status === 'active') counts.active += 1;
            if (reservation.status === 'completed') counts.completed += 1;
            if (reservation.status === 'cancelled') counts.cancelled += 1;

            return counts;
        },
        { total: 0, active: 0, completed: 0, cancelled: 0 },
    );
}

/** Looks up one mocked reservation for the detail and rebook routes. */
export function findReservation(id: string): IReservation | undefined {
    return RESERVATIONS_MOCK.find((reservation) => reservation.id === id);
}

/** UTC midnight for an ISO calendar date, so DST never shifts day counts. */
function toUtcTime(isoDate: string): number {
    const [year, month, day] = isoDate.split('-').map(Number);

    return Date.UTC(year, month - 1, day);
}

/** Whole days from the mocked today to the slot date; negative means upcoming. */
function daysSince(date: string): number {
    return Math.round((toUtcTime(MOCK_TODAY) - toUtcTime(date)) / DAY_IN_MS);
}

/**
 * «۳ روز پیش» / «۳ هفته پیش» / «۱ ماه پیش» / «۱ سال پیش».
 * Under a week the exact days are kept; weeks count whole elapsed weeks so a
 * 25-day-old slot reads «۳ هفته پیش» like the design copy.
 */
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
export function formatReservationDate(date: string): string {
    const dateLabel = toPersianDigits(RESERVATION_DATE_FORMATTER.format(new Date(toUtcTime(date))));

    return `${dateLabel} (${relativeDateLabel(daysSince(date))})`;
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
        case 'active':
            return 'رزروشده';
        case 'completed':
            return 'تکمیل شده';
        case 'cancelled':
            return 'لغو شده';
    }
}
