import type {
    IReservation,
    IReservationCounts,
    TReservationRange,
    TReservationStatus,
} from './bookings.models';

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const NUMBER_FORMATTER = new Intl.NumberFormat('en-US');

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
        dateLabel: 'امروز (۱۴ آبان)',
        daysAgo: 0,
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
        dateLabel: '۱۱ آبان (۳ روز پیش)',
        daysAgo: 3,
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
        dateLabel: '۱۲ آبان (۲ روز پیش)',
        daysAgo: 2,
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
        dateLabel: '۱۹ مهر (۲۵ روز پیش)',
        daysAgo: 25,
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
        dateLabel: '۴ مهر (۴۰ روز پیش)',
        daysAgo: 40,
        timeLabel: '۱۹:۳۰ تا ۲۱:۰۰',
        price: 380_000,
        status: 'cancelled',
        image: '/assets/images/search/venue-futsal.png',
        imageAlt: 'سالن بسکتبال مجموعه آزادی',
    },
];

/** Keeps the reservations whose slot falls inside the selected history window. */
export function filterReservations(
    reservations: readonly IReservation[],
    range: TReservationRange,
): IReservation[] {
    const option = RESERVATION_RANGE_OPTIONS.find((item) => item.id === range);
    const maxDays = option?.maxDays ?? Number.POSITIVE_INFINITY;

    return reservations.filter((reservation) => reservation.daysAgo <= maxDays);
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
