import { DEVICE_ID_COOKIE } from '@/constants/global.constant';
import { getClientCookie, setClientCookie } from '@/utils/cookie-client.util';
import { safeLocalStorage } from '@/utils/safe-storage.util';

const DEVICE_ID_STORAGE_KEY = 'persu.device_id';
const DEVICE_ID_COOKIE_EXPIRES_DAYS = 365;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string | null | undefined): value is string {
    return typeof value === 'string' && UUID_REGEX.test(value);
}

function generateUuid(): string {
    if (typeof globalThis.crypto?.randomUUID === 'function') {
        return globalThis.crypto.randomUUID();
    }

    const bytes = new Uint8Array(16);
    if (typeof globalThis.crypto?.getRandomValues === 'function') {
        globalThis.crypto.getRandomValues(bytes);
    } else {
        for (let i = 0; i < bytes.length; i += 1) {
            bytes[i] = Math.floor(Math.random() * 256);
        }
    }

    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function persistDeviceId(deviceId: string): void {
    setClientCookie(DEVICE_ID_COOKIE, deviceId, {
        expires: DEVICE_ID_COOKIE_EXPIRES_DAYS,
        path: '/',
        sameSite: 'lax',
    });
    safeLocalStorage.setItem(DEVICE_ID_STORAGE_KEY, deviceId);
}

/**
 * Reads the persisted guest device UUID from cookie or localStorage, or generates
 * and persists a new UUID to both stores.
 */
export function getOrCreateDeviceId(): string {
    const cookieId = getClientCookie(DEVICE_ID_COOKIE);
    if (isUuid(cookieId)) {
        safeLocalStorage.setItem(DEVICE_ID_STORAGE_KEY, cookieId);
        return cookieId;
    }

    const storedId = safeLocalStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (isUuid(storedId)) {
        persistDeviceId(storedId);
        return storedId;
    }

    const createdId = generateUuid();
    persistDeviceId(createdId);
    return createdId;
}
