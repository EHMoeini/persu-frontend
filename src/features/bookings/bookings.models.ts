/** Display models for the account's reservation history. */

/** Active = the slot is reserved and not finished; completed = played; cancelled = dropped. */
export type TReservationStatus = 'active' | 'completed' | 'cancelled';

/** The history window selected by the segmented control. */
export type TReservationRange = 'week' | 'month' | 'year' | 'all';

export interface IReservation {
    id: string;
    /** Human-facing booking reference. */
    code: string;
    facilityName: string;
    courtLabel: string;
    sportLabel: string;
    /** Single-colour sport glyph served from `/public`. */
    sportIcon: string;
    /** Intrinsic glyph box from the design. */
    sportIconClassName: string;
    /** Tint of the sport badge over the thumbnail. */
    sportTagClassName: string;
    dateLabel: string;
    /** Used only for the history filter; never rendered. */
    daysAgo: number;
    timeLabel: string;
    /** Paid amount in تومان. */
    price: number;
    status: TReservationStatus;
    /** Cover image; omitted when the design leaves the slot empty. */
    image?: string;
    imageAlt: string;
}

export interface IReservationCounts {
    total: number;
    active: number;
    completed: number;
    cancelled: number;
}
