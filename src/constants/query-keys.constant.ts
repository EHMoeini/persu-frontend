/** TanStack Query keys. One entry per cached resource. */
export const QUERY_KEYS = {
    AUTH_SESSION: ['AUTH_SESSION'] as const,
    PROFILE: ['PROFILE'] as const,
    POPULAR_FACILITIES: ['POPULAR_FACILITIES'] as const,
    FACILITY_SEARCH: (params: {
        query: string;
        sport?: string;
        sort?: string;
        minRating?: number | null;
        maxPrice?: number | null;
        freeSlotsOnly?: boolean;
        page?: number;
    }) => ['FACILITY_SEARCH', params] as const,
    FACILITY_DETAIL: (id: string) => ['FACILITY_DETAIL', id] as const,
    FACILITY_AVAILABILITY: (id: string, date: string, sessions = 1) =>
        ['FACILITY_AVAILABILITY', id, date, sessions] as const,
    RESERVATIONS: ['RESERVATIONS'] as const,
    RESERVATION_DETAIL: (id: string) => ['RESERVATION_DETAIL', id] as const,
    PAYMENT_DETAIL: (id: string) => ['PAYMENT_DETAIL', id] as const,
    CHAT_MESSAGE: ['CHAT_MESSAGE'] as const,
    CHAT_SESSIONS: ['CHAT_SESSIONS'] as const,
    CHAT_SESSION: ['CHAT_SESSION'] as const,
    CHAT_SESSION_DETAIL: (sessionId: string) => ['CHAT_SESSION', 'detail', sessionId] as const,
} as const;
