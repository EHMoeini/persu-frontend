/** TanStack Query keys. One entry per cached resource. */
export const QUERY_KEYS = {
    AUTH_SESSION: ['AUTH_SESSION'] as const,
    PROFILE: ['PROFILE'] as const,
    POPULAR_FACILITIES: ['POPULAR_FACILITIES'] as const,
    FACILITY_SEARCH: (query: string, page?: number, city?: string, type?: string) =>
        page === undefined && city === undefined && type === undefined
            ? (['FACILITY_SEARCH', query] as const)
            : (['FACILITY_SEARCH', query, { page, city, type }] as const),
    FACILITY_DETAIL: (id: string) => ['FACILITY_DETAIL', id] as const,
    FACILITY_AVAILABILITY: (id: string, date: string, sessions = 1) =>
        ['FACILITY_AVAILABILITY', id, date, sessions] as const,
    RESERVATIONS: ['RESERVATIONS'] as const,
    RESERVATION_DETAIL: (id: string) => ['RESERVATION_DETAIL', id] as const,
    PAYMENT_DETAIL: (id: string) => ['PAYMENT_DETAIL', id] as const,
    CHAT_MESSAGE: ['CHAT_MESSAGE'] as const,
    CHAT_SESSION: ['CHAT_SESSION'] as const,
} as const;
