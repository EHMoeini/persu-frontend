/**
 * Fallback sports facility catalog and deterministic slot availability for offline/mock flows.
 * // shortcut: static in-memory fallback catalog and hash-based slots, replace once live /api/facilities is guaranteed reachable
 */

const RESERVATION_TIMEZONE = 'Asia/Tehran';
const TEHRAN_UTC_OFFSET = '+03:30';
const DEFAULT_OPENING_HOURS = '08:00 - 23:00';

/** Wire shape matching OpenAPI `Facility`. */
export interface IMockFacility {
    id: string;
    name: string;
    description?: string;
    category?: string;
    type?: string;
    location?: string;
    price: number;
    picture?: string;
    rating: number;
    availability?: boolean;
}

/** Wire shape matching OpenAPI `FacilityDetail`. */
export interface IMockFacilityDetail extends IMockFacility {
    city?: string;
    province?: string;
    district?: string;
    address?: string;
    latitude?: number | null;
    longitude?: number | null;
    phone?: string;
    price_irr?: number | null;
    price_display?: string;
    rating_count?: number;
    opening_hours?: string;
    sports?: unknown;
    amenities?: unknown;
    gender?: string;
    image_url?: string;
    source_name?: string;
    source_url?: string;
}

/** Wire shape matching OpenAPI `FacilityListResponse`. */
export interface IMockFacilityListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: IMockFacility[];
}

/** Wire shape matching OpenAPI `AvailabilityFacility`. */
export interface IMockAvailabilityFacility {
    id: string;
    name: string;
    type?: string;
    city?: string;
    openingHours: string;
    price: number;
    availability?: boolean;
}

/** Wire shape matching OpenAPI `AvailabilitySlot`. */
export interface IMockAvailabilitySlot {
    start: string;
    end: string;
    startAt: string;
    endAt: string;
    available: boolean;
}

/** Wire shape matching OpenAPI `AvailabilityResponse`. */
export interface IMockAvailabilityResponse {
    facility: IMockAvailabilityFacility;
    date: string;
    gregorianDate: string;
    timezone: string;
    sessions: number;
    durationMinutes: number;
    pricePerSession: number;
    totalPrice: number;
    slots: IMockAvailabilitySlot[];
}

export interface IMockFacilitySearchOptions {
    city?: string;
    type?: string;
    page?: number;
    pageSize?: number;
}

export const MOCK_FACILITIES: readonly IMockFacilityDetail[] = [
    {
        id: 'mock-padel-niavaran',
        name: 'باشگاه پدل آسمان نیاوران',
        description:
            'زمین‌های پدل استاندارد با کفپوش چمن مصنوعی درجه‌یک، نورپردازی مسابقاتی و فضای استراحت روباز در شمال تهران.',
        category: 'پدل و تنیس',
        type: 'زمین پدل',
        location: 'تهران، نیاوران، خیابان باهنر',
        city: 'تهران',
        province: 'تهران',
        district: 'نیاوران',
        address: 'تهران، نیاوران، خیابان باهنر، کوچه یاس، پلاک ۱۴',
        latitude: 35.8174,
        longitude: 51.4712,
        phone: '021-22801420',
        price: 680_000,
        price_irr: 6_800_000,
        price_display: '۶۸۰,۰۰۰ تومان',
        picture: '/assets/images/search/venue-padel.png',
        image_url: '/assets/images/search/venue-padel.png',
        rating: 4.9,
        rating_count: 128,
        availability: true,
        opening_hours: '08:00 - 23:00',
        sports: ['پدل', 'تنیس'],
        amenities: [
            { title: 'رختکن و دوش اختصاصی' },
            { title: 'پارکینگ اختصاصی' },
            { title: 'اجاره راکت و توپ' },
            { title: 'کافه ورزشی' },
            { title: 'اینترنت وای‌فای' },
        ],
        gender: 'آقایان و بانوان',
        source_name: 'persu-mock',
    },
    {
        id: 'mock-futsal-saadatabad',
        name: 'سالن فوتسال و چمن سعادت‌آباد',
        description:
            'سالن سرپوشیده فوتسال و چمن مصنوعی با تهویه مطبوع، رختکن تیمی و جایگاه تماشاگران مناسب مسابقات دوستانه.',
        category: 'فوتبال و چمن',
        type: 'سالن فوتسال',
        location: 'تهران، سعادت‌آباد، بلوار دریا',
        city: 'تهران',
        province: 'تهران',
        district: 'سعادت‌آباد',
        address: 'تهران، سعادت‌آباد، بلوار دریا، نبش خیابان مطهری، پلاک ۸',
        latitude: 35.7782,
        longitude: 51.3748,
        phone: '021-88694510',
        price: 540_000,
        price_irr: 5_400_000,
        price_display: '۵۴۰,۰۰۰ تومان',
        picture: '/assets/images/search/venue-futsal.png',
        image_url: '/assets/images/search/venue-futsal.png',
        rating: 4.7,
        rating_count: 94,
        availability: true,
        opening_hours: '09:00 - 23:00',
        sports: ['فوتسال', 'فوتبال'],
        amenities: [
            { title: 'رختکن و دوش' },
            { title: 'پارکینگ رایگان' },
            { title: 'اجاره توپ و کاور' },
            { title: 'بوفه و نوشیدنی' },
        ],
        gender: 'آقایان و بانوان',
        source_name: 'persu-mock',
    },
    {
        id: 'mock-pool-vanak',
        name: 'مجموعه آبی و استخر ونک',
        description:
            'استخر سرپوشیده استاندارد با تصفیه ازن، سونا خشک و بخار، جکوزی و بخش آموزش شنا با مربیان مجرب.',
        category: 'استخر و شنا',
        type: 'استخر سرپوشیده',
        location: 'تهران، میدان ونک، خیابان ملاصدرا',
        city: 'تهران',
        province: 'تهران',
        district: 'ونک',
        address: 'تهران، میدان ونک، خیابان ملاصدرا، خیابان شیراز شمالی، پلاک ۲۲',
        latitude: 35.7575,
        longitude: 51.4099,
        phone: '021-88043219',
        price: 320_000,
        price_irr: 3_200_000,
        price_display: '۳۲۰,۰۰۰ تومان',
        picture: '/assets/images/search/venue-pool.png',
        image_url: '/assets/images/search/venue-pool.png',
        rating: 4.6,
        rating_count: 210,
        availability: true,
        opening_hours: '07:00 - 22:00',
        sports: ['شنا', 'آب‌درمانی'],
        amenities: [
            { title: 'رختکن و دوش آب گرم' },
            { title: 'مربی اختصاصی شنا' },
            { title: 'کافه سلامت' },
            { title: 'پارکینگ' },
        ],
        gender: 'سانس مجزا آقایان و بانوان',
        source_name: 'persu-mock',
    },
    {
        id: 'mock-tennis-enghelab',
        name: 'آکادمی تنیس انقلاب',
        description:
            'زمین تنیس خاک رس و هاردکورت با استاندارد فدراسیون، امکان رزرو مربی تخصصی و اجاره تجهیزات حرفه‌ای.',
        category: 'پدل و تنیس',
        type: 'زمین تنیس',
        location: 'تهران، خیابان ولیعصر، مجموعه انقلاب',
        city: 'تهران',
        province: 'تهران',
        district: 'ولیعصر',
        address: 'تهران، بزرگراه نیایش، مجموعه ورزشی انقلاب، بخش تنیس',
        latitude: 35.7891,
        longitude: 51.4041,
        phone: '021-22661180',
        price: 750_000,
        price_irr: 7_500_000,
        price_display: '۷۵۰,۰۰۰ تومان',
        picture: '/assets/images/search/venue-tennis.png',
        image_url: '/assets/images/search/venue-tennis.png',
        rating: 4.8,
        rating_count: 164,
        availability: true,
        opening_hours: '07:00 - 21:00',
        sports: ['تنیس', 'پدل'],
        amenities: [
            { title: 'رختکن و دوش' },
            { title: 'اجاره راکت تنیس' },
            { title: 'مربی تخصصی' },
            { title: 'کافه فضای باز' },
            { title: 'پارکینگ' },
        ],
        gender: 'آقایان و بانوان',
        source_name: 'persu-mock',
    },
    {
        id: 'mock-basketball-shahrak',
        name: 'سالن بسکتبال شهرک غرب',
        description:
            'کفپوش پارکت استاندارد، سبدهای حرفه‌ای با تخته سکوریت، رختکن مجهز و امکان برگزاری تمرینات تیمی.',
        category: 'بسکتبال',
        type: 'سالن بسکتبال',
        location: 'تهران، شهرک غرب، بلوار دادمان',
        city: 'تهران',
        province: 'تهران',
        district: 'شهرک غرب',
        address: 'تهران، شهرک غرب، بلوار دادمان، خیابان درختی، پلاک ۳۱',
        latitude: 35.7641,
        longitude: 51.3624,
        phone: '021-88371905',
        price: 480_000,
        price_irr: 4_800_000,
        price_display: '۴۸۰,۰۰۰ تومان',
        picture: '/assets/images/search/venue-futsal.png',
        image_url: '/assets/images/search/venue-futsal.png',
        rating: 4.5,
        rating_count: 73,
        availability: true,
        opening_hours: '08:00 - 22:00',
        sports: ['بسکتبال'],
        amenities: [
            { title: 'رختکن و دوش' },
            { title: 'پارکینگ' },
            { title: 'مربی بسکتبال' },
            { title: 'اینترنت وای‌فای' },
        ],
        gender: 'آقایان و بانوان',
        source_name: 'persu-mock',
    },
];

export function isMockFacilityId(id: string): boolean {
    return id.startsWith('mock-');
}

function normalizeSearchText(value: string): string {
    return value
        .replace(/[يى]/g, 'ی')
        .replace(/ك/g, 'ک')
        .replace(/\u200c/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

function toFacilitySummary(detail: IMockFacilityDetail): IMockFacility {
    return {
        id: detail.id,
        name: detail.name,
        description: detail.description,
        category: detail.category,
        type: detail.type,
        location: detail.location,
        price: detail.price,
        picture: detail.picture,
        rating: detail.rating,
        availability: detail.availability,
    };
}

/** Filters and paginates the fallback facility list matching `GET /api/facilities`. */
export function searchMockFacilities(
    query = '',
    options: IMockFacilitySearchOptions = {},
): IMockFacilityListResponse {
    const normalizedQuery = normalizeSearchText(query);
    const normalizedCity = options.city ? normalizeSearchText(options.city) : '';
    const normalizedType = options.type ? normalizeSearchText(options.type) : '';

    const filtered = MOCK_FACILITIES.filter((facility) => {
        if (normalizedCity && normalizeSearchText(facility.city ?? '') !== normalizedCity) {
            return false;
        }
        if (normalizedType) {
            const typeText = normalizeSearchText(
                `${facility.type ?? ''} ${facility.category ?? ''}`,
            );
            if (!typeText.includes(normalizedType)) return false;
        }
        if (!normalizedQuery) return true;

        const sportsText = Array.isArray(facility.sports) ? facility.sports.join(' ') : '';
        const haystack = normalizeSearchText(
            [
                facility.name,
                facility.description,
                facility.category,
                facility.type,
                facility.location,
                facility.city,
                facility.district,
                sportsText,
            ]
                .filter(Boolean)
                .join(' '),
        );
        return haystack.includes(normalizedQuery);
    });

    const page = Math.max(1, Math.floor(options.page ?? 1));
    const pageSize = Math.max(1, Math.min(100, Math.floor(options.pageSize ?? 20)));
    const start = (page - 1) * pageSize;
    const paged = filtered.slice(start, start + pageSize).map(toFacilitySummary);

    return {
        count: filtered.length,
        next: start + pageSize < filtered.length ? `?page=${page + 1}` : null,
        previous: page > 1 ? `?page=${page - 1}` : null,
        results: paged,
    };
}

/** Returns full fallback detail for a `mock-*` facility, or `null` when unknown. */
export function getMockFacilityDetail(id: string): IMockFacilityDetail | null {
    return MOCK_FACILITIES.find((facility) => facility.id === id) ?? null;
}

/** Converts a Jalali `YYYY-MM-DD` date string to Gregorian `YYYY-MM-DD`. */
export function jalaliToGregorianDate(jalaliDate: string): string {
    const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(jalaliDate.trim());
    if (!match) {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: RESERVATION_TIMEZONE,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(new Date());
    }

    const jy = Number(match[1]);
    const jm = Number(match[2]);
    const jd = Number(match[3]);

    const gyBase = jy > 979 ? 1600 : 621;
    const jyAdj = jy > 979 ? jy - 979 : jy;
    let days =
        365 * jyAdj +
        Math.floor(jyAdj / 33) * 8 +
        Math.floor(((jyAdj % 33) + 3) / 4) +
        78 +
        jd +
        (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);

    let gy = gyBase + 400 * Math.floor(days / 146097);
    days %= 146097;
    if (days > 36524) {
        gy += 100 * Math.floor(--days / 36524);
        days %= 36524;
        if (days >= 365) days += 1;
    }

    gy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) {
        gy += Math.floor((days - 1) / 365);
        days = (days - 1) % 365;
    }

    let gd = days + 1;
    const isLeap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
    const monthDays = [0, 31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let gm = 1;
    while (gm <= 12 && gd > monthDays[gm]) {
        gd -= monthDays[gm];
        gm += 1;
    }

    return `${String(gy).padStart(4, '0')}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
}

/** Converts a Gregorian `YYYY-MM-DD` and Tehran local `HH:MM` to a UTC ISO instant. */
export function toTehranUtcIso(gregorianDate: string, timeHm: string): string {
    const parsed = new Date(`${gregorianDate}T${timeHm}:00${TEHRAN_UTC_OFFSET}`);
    return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function parseOpeningHourBounds(openingHours?: string): { openHour: number; closeHour: number } {
    const match = /(\d{1,2}):\d{2}\s*[-–]\s*(\d{1,2}):\d{2}/.exec(openingHours ?? '');
    if (!match) return { openHour: 8, closeHour: 23 };

    const openHour = Math.max(0, Math.min(22, Number(match[1])));
    const closeHour = Math.max(openHour + 1, Math.min(24, Number(match[2])));
    return { openHour, closeHour };
}

function isMockHourReserved(facilityId: string, jalaliDate: string, hour: number): boolean {
    const seed = `${facilityId}:${jalaliDate}:${hour}`;
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i += 1) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0) % 4 === 0;
}

function formatHour(hour: number): string {
    return `${String(hour).padStart(2, '0')}:00`;
}

/** Returns deterministic fallback availability matching OpenAPI `AvailabilityResponse`. */
export function getMockAvailability(
    facilityId: string,
    date: string,
    sessions = 1,
): IMockAvailabilityResponse {
    const safeSessions = Math.max(1, Math.min(12, Math.floor(sessions || 1)));
    const matched = getMockFacilityDetail(facilityId);
    const base = matched ?? MOCK_FACILITIES[0];
    const openingHours = base.opening_hours ?? DEFAULT_OPENING_HOURS;
    const { openHour, closeHour } = parseOpeningHourBounds(openingHours);
    const gregorianDate = jalaliToGregorianDate(date);
    const durationMinutes = safeSessions * 60;
    const pricePerSession = base.price;
    const totalPrice = pricePerSession * safeSessions;

    const slots: IMockAvailabilitySlot[] = [];
    for (let hour = openHour; hour + safeSessions <= closeHour; hour += 1) {
        const start = formatHour(hour);
        const end = formatHour(hour + safeSessions);
        const startAt = toTehranUtcIso(gregorianDate, start);
        const endAt = new Date(
            new Date(startAt).getTime() + durationMinutes * 60_000,
        ).toISOString();

        let available = true;
        for (let offset = 0; offset < safeSessions; offset += 1) {
            if (isMockHourReserved(facilityId, date, hour + offset)) {
                available = false;
                break;
            }
        }

        slots.push({ start, end, startAt, endAt, available });
    }

    return {
        facility: {
            id: matched ? matched.id : facilityId,
            name: base.name,
            type: base.type,
            city: base.city,
            openingHours,
            price: pricePerSession,
            availability: base.availability ?? true,
        },
        date,
        gregorianDate,
        timezone: RESERVATION_TIMEZONE,
        sessions: safeSessions,
        durationMinutes,
        pricePerSession,
        totalPrice,
        slots,
    };
}
