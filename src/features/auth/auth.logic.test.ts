import { describe, expect, test } from 'bun:test';

import { AUTH_COPY } from './auth.copy';
import { buildAuthHref, mapAuthError, sanitizeRedirectPath } from './auth.logic';

describe('sanitizeRedirectPath', () => {
    test('returns null for missing, blank, or non-relative values', () => {
        expect(sanitizeRedirectPath()).toBeNull();
        expect(sanitizeRedirectPath(null)).toBeNull();
        expect(sanitizeRedirectPath('')).toBeNull();
        expect(sanitizeRedirectPath('   ')).toBeNull();
        expect(sanitizeRedirectPath('facilities/123')).toBeNull();
        expect(sanitizeRedirectPath('profile')).toBeNull();
    });

    test('rejects protocol-relative, backslash, and explicit protocol URLs', () => {
        expect(sanitizeRedirectPath('//evil.com')).toBeNull();
        expect(sanitizeRedirectPath('/\\evil.com')).toBeNull();
        expect(sanitizeRedirectPath('https://evil.com/path')).toBeNull();
        expect(sanitizeRedirectPath('http://localhost:3000/')).toBeNull();
        expect(sanitizeRedirectPath('javascript:alert(1)')).toBeNull();
        expect(sanitizeRedirectPath('/redirect://evil.com')).toBeNull();
    });

    test('rejects auth routes to prevent login loops', () => {
        expect(sanitizeRedirectPath('/user-check')).toBeNull();
        expect(sanitizeRedirectPath('/user-check?phone=9123456789')).toBeNull();
        expect(sanitizeRedirectPath('/login')).toBeNull();
        expect(sanitizeRedirectPath('/login/')).toBeNull();
        expect(sanitizeRedirectPath('/register?phone=9123456789')).toBeNull();
        expect(sanitizeRedirectPath('/otp')).toBeNull();
        expect(sanitizeRedirectPath('/forgot-password')).toBeNull();
        expect(sanitizeRedirectPath('/complete-profile?redirect=/bookings')).toBeNull();
    });

    test('preserves valid relative app paths with query strings and hashes', () => {
        expect(sanitizeRedirectPath('/')).toBe('/');
        expect(sanitizeRedirectPath(' /profile ')).toBe('/profile');
        expect(sanitizeRedirectPath('/facilities/abc-123')).toBe('/facilities/abc-123');
        expect(sanitizeRedirectPath('/facilities/abc-123?date=1405-09-22&sessions=2')).toBe(
            '/facilities/abc-123?date=1405-09-22&sessions=2',
        );
        expect(sanitizeRedirectPath('/bookings/123?confirmed=1#summary')).toBe(
            '/bookings/123?confirmed=1#summary',
        );
    });
});

describe('buildAuthHref', () => {
    test('returns bare path when no params or only empty params are given', () => {
        expect(buildAuthHref('/user-check')).toBe('/user-check');
        expect(buildAuthHref('/user-check', { phone: undefined, redirect: null })).toBe(
            '/user-check',
        );
    });

    test('preserves phone and sanitized redirect across auth steps', () => {
        expect(
            buildAuthHref('/login', {
                phone: '9123456789',
                redirect: '/facilities/abc?date=1405-09-22',
            }),
        ).toBe('/login?phone=9123456789&redirect=%2Ffacilities%2Fabc%3Fdate%3D1405-09-22');
    });

    test('drops unsafe or auth-loop redirect targets', () => {
        expect(
            buildAuthHref('/register', {
                phone: '9123456789',
                redirect: 'https://evil.com',
            }),
        ).toBe('/register?phone=9123456789');

        expect(
            buildAuthHref('/user-check', {
                redirect: '/login?phone=9123456789',
            }),
        ).toBe('/user-check');
    });
});

describe('mapAuthError', () => {
    test('maps sms_unavailable and 503 status to Persian SMS unavailable message', () => {
        expect(mapAuthError('sms_unavailable')).toBe(AUTH_COPY.smsUnavailable);
        expect(mapAuthError(undefined, 503)).toBe(AUTH_COPY.smsUnavailable);
    });

    test('falls back to generic error for unknown codes', () => {
        expect(mapAuthError('unknown_code')).toBe(AUTH_COPY.genericError);
        expect(mapAuthError()).toBe(AUTH_COPY.genericError);
    });
});
