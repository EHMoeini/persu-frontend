/** Wire and display models for reservations and payments. */

export type TReservationStatus =
    'pending_payment' | 'confirmed' | 'cancelled' | 'completed' | 'expired';

export type TPaymentStatus = 'initiated' | 'paid' | 'failed' | 'cancelled' | 'expired';

/** The history window selected by the segmented control. */
export type TReservationRange = 'week' | 'month' | 'year' | 'all';

export interface IReservationFacilityWire {
    id: string;
    name: string;
    type?: string;
    city?: string;
    picture?: string;
    price: number;
}

export interface IReservationWire {
    id: string;
    status: TReservationStatus;
    statusDisplay: string;
    facility: IReservationFacilityWire;
    /** Jalali date (`YYYY-MM-DD`). */
    date: string;
    /** Gregorian date (`YYYY-MM-DD`). */
    gregorianDate: string;
    startTime: string;
    endTime: string;
    startAt: string;
    endAt: string;
    sessions: number;
    players: number;
    pricePerSession: number;
    totalPrice: number;
    paymentStatus: string | null;
    paymentId: string | null;
    canCancel: boolean;
    createdAt: string;
    confirmedAt?: string | null;
    cancelledAt?: string | null;
    cancellationReason?: string | null;
}

export interface IReservationListParams {
    status?: TReservationStatus;
    facility?: string;
    date?: string;
    page?: number;
    page_size?: number;
}

export interface IPaginatedReservationResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: IReservationWire[];
}

export interface IReservationCreateInput {
    facility: string;
    /** Jalali date (`YYYY-MM-DD`). */
    date: string;
    /** Local start time (`HH:MM`). */
    startTime: string;
    sessions: number;
    players: number;
}

export interface IPayment {
    id: string;
    gateway?: string;
    authority: string;
    amount: number;
    status: TPaymentStatus;
    reference?: string;
    createdAt: string;
    paidAt?: string | null;
}

export interface IReservationCreateResponse {
    reservation: IReservationWire;
    payment: IPayment;
    paymentUrl: string;
}

export interface IPaymentCallbackResponse {
    payment: IPayment;
    reservation: IReservationWire;
}

export interface IAvailabilitySlot {
    start: string;
    end: string;
    startAt: string;
    endAt: string;
    available: boolean;
}

export interface IAvailabilityFacility {
    id: string;
    name: string;
    type?: string;
    city?: string;
    openingHours?: string;
    price: number;
    availability?: boolean;
}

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

export interface IReservation {
    id: string;
    facilityId: string;
    facilityName: string;
    facilityCity?: string;
    subtitle: string;
    sportLabel: string;
    /** Single-colour sport glyph served from `/public`. */
    sportIcon: string;
    /** Intrinsic glyph box from the design. */
    sportIconClassName: string;
    /** Tint of the sport badge over the thumbnail. */
    sportTagClassName: string;
    /** Gregorian slot date (`YYYY-MM-DD`); used for sorting and relative labels. */
    date: string;
    /** Jalali date (`YYYY-MM-DD`) returned by the API. */
    jalaliDate: string;
    /** Localized time range (`۱۸:۳۰ تا ۲۰:۰۰`). */
    timeLabel: string;
    sessions: number;
    players: number;
    pricePerSession: number;
    price: number;
    status: TReservationStatus;
    canCancel: boolean;
    paymentId: string | null;
    paymentStatus: string | null;
    cancellationReason: string;
    image?: string;
    imageAlt: string;
}

export interface IReservationCounts {
    total: number;
    active: number;
    completed: number;
    cancelled: number;
}

export interface IRebookDateOption {
    /** Jalali `YYYY-MM-DD` sent to availability and reservation creation APIs. */
    jalaliDate: string;
    /** Short Persian label for date chips. */
    label: string;
}
