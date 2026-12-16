/**
 * External API paths. Paths only, never starting with `/` — the caller
 * prepends `process.env.NEXT_PUBLIC_API_BASE_URL` (which ends with `/`).
 * `/auth/*` is public except `AUTH_SESSION`, which requires a Bearer token.
 * `/api/*` requires a Bearer token except public `/api/facilities*` endpoints.
 */
export const EXTERNAL_ENDPOINTS = {
    AUTH_CHECK: 'auth/check',
    AUTH_REGISTER: 'auth/register',
    AUTH_LOGIN: 'auth/login',
    AUTH_LOGOUT: 'auth/logout',
    AUTH_OTP_SEND: 'auth/otp/send',
    AUTH_OTP_VERIFY: 'auth/otp/verify',
    AUTH_REFRESH: 'auth/refresh',
    AUTH_SESSION: 'auth/session',
    PROFILE_ME: 'api/me',
    FACILITIES_SEARCH: 'api/facilities',
    FACILITY_DETAIL: (id: string) => `api/facilities/${id}`,
    FACILITY_AVAILABILITY: (id: string) => `api/facilities/${id}/availability`,
    RESERVATIONS: 'api/reservations',
    RESERVATION_DETAIL: (id: string) => `api/reservations/${id}`,
    RESERVATION_CANCEL: (id: string) => `api/reservations/${id}/cancel`,
    PAYMENTS_INITIATE: 'api/payments/initiate',
    PAYMENTS_CALLBACK: 'api/payments/callback',
    PAYMENT_DETAIL: (id: string) => `api/payments/${id}`,
    PAYMENT_VERIFY: (id: string) => `api/payments/${id}/verify`,
    CHAT: 'api/chat',
    CHAT_SESSIONS: 'api/chat/sessions',
    CHAT_SESSION: (sessionId: string) => `api/chat/sessions/${sessionId}`,
} as const;
