/** Wire payload returned by `GET /api/facilities/{facility_id}` (`FacilityDetail`). */
export interface IFacilityDetailResponse {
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

/** Compact facility summary embedded in `AvailabilityResponse`. */
export interface IAvailabilityFacility {
    id: string;
    name: string;
    type?: string;
    city?: string;
    openingHours: string;
    price: number;
    availability?: boolean;
}

/** Single hourly/multi-session bookable interval in `AvailabilityResponse`. */
export interface IAvailabilitySlot {
    start: string;
    end: string;
    startAt: string;
    endAt: string;
    available: boolean;
}

/** Wire payload returned by `GET /api/facilities/{facility_id}/availability`. */
export interface IAvailabilityResponse {
    facility: IAvailabilityFacility;
    date: string;
    gregorianDate: string;
    timezone: string;
    sessions: number;
    durationMinutes: number;
    pricePerSession: number;
    totalPrice: number;
    slots: IAvailabilitySlot[];
}

/** One image in the facility media gallery. */
export interface IFacilityImage {
    id: string;
    src: string;
    alt: string;
}

/** One quick-spec pill under the facility title. */
export interface IFacilitySpec {
    id: string;
    label: string;
    icon: string;
    iconClassName: string;
    masked?: boolean;
}

/** One service tile in the amenities bento grid. */
export interface IFacilityAmenity {
    id: string;
    title: string;
    detail?: string;
    icon: string;
    iconClassName: string;
    masked?: boolean;
}

/** One selectable Jalali day in the 7-day date strip. */
export interface IJalaliDayOption {
    /** Jalali `YYYY-MM-DD` sent to `?date=`. */
    date: string;
    weekdayLabel: string;
    shortDateLabel: string;
    /** Full display label, e.g. «شنبه ۲۴ آبان». */
    fullLabel: string;
    badge?: 'today' | 'tomorrow';
}

/** The Time Slot summarised in the sticky booking bar. */
export interface ISelectedSlot {
    /** `${jalaliDate}:${start}` — identifies the selected chip. */
    key: string;
    /** e.g. «امروز (شنبه ۲۴ آبان)» */
    dayLabel: string;
    time: string;
    price: number;
    durationMinutes: number;
}

/** View model mapped from `IFacilityDetailResponse`. */
export interface IFacilityDetailView {
    id: string;
    name: string;
    address: string;
    mapHref: string | null;
    rating: number;
    ratingCount: number;
    hasAvailability: boolean;
    sportLabel: string;
    specs: readonly IFacilitySpec[];
    description: string;
    amenities: readonly IFacilityAmenity[];
    pricing: {
        amount: number;
        display?: string;
        unit: string;
    };
    gallery: readonly IFacilityImage[];
}
