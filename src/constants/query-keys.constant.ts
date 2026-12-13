/** TanStack Query keys. One entry per cached resource. */
export const QUERY_KEYS = {
    AUTH_SESSION: ['AUTH_SESSION'] as const,
    PROFILE: ['PROFILE'] as const,
    POPULAR_FACILITIES: ['POPULAR_FACILITIES'] as const,
    FACILITY_SEARCH: (query: string) => ['FACILITY_SEARCH', query] as const,
    FACILITY_DETAIL: (id: string) => ['FACILITY_DETAIL', id] as const,
    FACILITY_AVAILABILITY: (id: string, date: string, sessions = 1) =>
        ['FACILITY_AVAILABILITY', id, date, sessions] as const,
} as const;
