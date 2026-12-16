import { AUTH_COPY } from './auth.copy';

/** Persian and Arabic-Indic digits, indexed by their Latin value. */
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Converts Persian/Arabic digits to Latin; other characters pass through. */
export function toLatinDigits(input: string): string {
    return input.replace(/[۰-۹٠-٩]/g, (digit) => {
        const persianIndex = PERSIAN_DIGITS.indexOf(digit);
        if (persianIndex !== -1) return String(persianIndex);
        return String(ARABIC_DIGITS.indexOf(digit));
    });
}

/** Renders Latin digits as Persian digits for display. */
export function toPersianDigits(input: string): string {
    return input.replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
}

/** The OTP value kept in state: digits only, Latin, capped at 6. */
export function normalizeOtpInput(input: string): string {
    return toLatinDigits(input).replace(/\D/g, '').slice(0, 6);
}

/** mm:ss countdown in Persian digits, zero-padded. */
export function formatCountdown(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return toPersianDigits(
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
    );
}

const AUTH_ERROR_COPY: Record<string, string> = {
    validation_error: AUTH_COPY.validationError,
    invalid_credentials: AUTH_COPY.invalidCredentials,
    invalid_otp: AUTH_COPY.invalidOtp,
    phone_already_registered: AUTH_COPY.phoneAlreadyRegistered,
    rate_limited: AUTH_COPY.rateLimited,
    unauthorized: AUTH_COPY.sessionExpired,
    invalid_refresh_token: AUTH_COPY.sessionExpired,
    sms_unavailable: AUTH_COPY.smsUnavailable,
};

/** Maps a backend error code (or HTTP 503 fallback) to Persian UI copy. Pure; no HTTP imports. */
export function mapAuthError(code?: string, status?: number): string {
    if (code && AUTH_ERROR_COPY[code]) return AUTH_ERROR_COPY[code];
    if (status === 503) return AUTH_COPY.smsUnavailable;
    return AUTH_COPY.genericError;
}

const AUTH_ROUTE_PREFIXES = [
    '/user-check',
    '/login',
    '/register',
    '/otp',
    '/forgot-password',
    '/complete-profile',
] as const;

const INTERNAL_ORIGIN = 'https://persu.local';

function isAuthRoute(pathname: string): boolean {
    return AUTH_ROUTE_PREFIXES.some(
        (route) => pathname === route || pathname.startsWith(`${route}/`),
    );
}

/**
 * Validates a post-auth redirect target: must be a relative path starting with
 * `/`, not `//`, without an explicit protocol, and not pointing into auth.
 */
export function sanitizeRedirectPath(value?: string | null): string | null {
    const trimmed = value?.trim();
    if (!trimmed) return null;

    if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
        return null;
    }

    if (trimmed.includes('://') || /[\r\n\0]/.test(trimmed)) {
        return null;
    }

    try {
        const parsed = new URL(trimmed, INTERNAL_ORIGIN);
        if (parsed.origin !== INTERNAL_ORIGIN) return null;
        if (isAuthRoute(parsed.pathname)) return null;
    } catch {
        return null;
    }

    return trimmed;
}

/** Builds an auth route URL while preserving sanitized query parameters. */
export function buildAuthHref(
    path: string,
    params?: Record<string, string | null | undefined>,
): string {
    if (!params) return path;

    const search = new URLSearchParams();
    for (const [key, rawValue] of Object.entries(params)) {
        if (!rawValue) continue;

        if (key === 'redirect') {
            const safeRedirect = sanitizeRedirectPath(rawValue);
            if (safeRedirect) search.set('redirect', safeRedirect);
            continue;
        }

        search.set(key, rawValue);
    }

    const query = search.toString();
    return query ? `${path}?${query}` : path;
}
