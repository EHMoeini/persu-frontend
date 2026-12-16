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
    sports?: string[] | string | Record<string, unknown>;
    amenities?: (string | Record<string, unknown>)[] | Record<string, unknown>;
    images?: string[];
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
    openingHours?: string;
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
    /** Jalali `YYYY-MM-DD` sent to `POST /api/reservations`. */
    date: string;
    /** Local start time `HH:MM`. */
    startTime: string;
    /** Local end time `HH:MM`. */
    endTime: string;
    /** e.g. «امروز (شنبه ۲۴ آبان)» */
    dayLabel: string;
    time: string;
    sessions: number;
    players: number;
    price: number;
    durationMinutes: number;
}

/** Persisted booking selection restored after returning from `/user-check`. */
export interface IBookingDraft {
    facilityId: string;
    date: string;
    startTime: string;
    sessions: number;
    players: number;
}

/** Public user payload returned by `GET/PATCH /api/me` and `/auth/session`. */
export interface IFacilityUser {
    id: string;
    phone: string;
    nickName?: string;
    avatar?: string;
}

export interface IFacilityProfileResponse {
    user: IFacilityUser;
}

/** Request payload for `POST /api/reservations`. */
export interface IReservationCreateInput {
    facility: string;
    date: string;
    startTime: string;
    sessions: number;
    players: number;
}

/** Subset of `ReservationCreateResponse` needed to route into payment. */
export interface ICreatedReservationResponse {
    reservation: {
        id: string;
        status: string;
    };
    paymentUrl: string;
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
