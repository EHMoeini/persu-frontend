/** Pure logic for the Persu AI assistant (آرنا) chat feature. Zero http/next/react imports. */

import type {
    IChatErrorState,
    IChatLinkItem,
    IChatMessage,
    IChatResponseData,
    IChatServerMessage,
    IChatSessionState,
    TChatAuthScope,
} from './chat.models';

export const MAX_CHAT_MESSAGE_LENGTH = 1500;

export type TReplySegment = {
    type: 'text' | 'bold' | 'link';
    value: string;
    href?: string;
    external?: boolean;
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const INLINE_TOKEN_REGEX =
    /\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)|\*\*([^*\n]+?)\*\*|(https?:\/\/[^\s<>"')]+)/g;
const TRAILING_URL_PUNCTUATION_REGEX = /[.,،؛!?:]+$/;

export function isValidUuid(value: string): boolean {
    return typeof value === 'string' && UUID_REGEX.test(value);
}

function generateFallbackUuid(): string {
    const bytes = new Uint8Array(16);
    if (typeof globalThis.crypto?.getRandomValues === 'function') {
        globalThis.crypto.getRandomValues(bytes);
    } else {
        for (let i = 0; i < bytes.length; i += 1) {
            bytes[i] = Math.floor(Math.random() * 256);
        }
    }

    // RFC 4122 v4 version and variant bits.
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function createChatConversationId(randomUuid?: () => string): string {
    if (randomUuid) {
        const candidate = randomUuid();
        if (isValidUuid(candidate)) return candidate;
    }

    if (typeof globalThis.crypto?.randomUUID === 'function') {
        return globalThis.crypto.randomUUID();
    }

    return generateFallbackUuid();
}

function resolveSafeLink(rawHref: string): { href: string; external: boolean } | null {
    const trimmed = rawHref.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
        return { href: trimmed, external: false };
    }

    if (/^https?:\/\//i.test(trimmed)) {
        return { href: trimmed, external: true };
    }

    return null;
}

function pushTextSegment(segments: TReplySegment[], value: string): void {
    if (!value) return;

    const last = segments[segments.length - 1];
    if (last && last.type === 'text') {
        last.value += value;
        return;
    }

    segments.push({ type: 'text', value });
}

function parseReplyLine(line: string): TReplySegment[] {
    if (!line) return [];

    const segments: TReplySegment[] = [];
    let cursor = 0;
    INLINE_TOKEN_REGEX.lastIndex = 0;

    let match: RegExpExecArray | null;
    while ((match = INLINE_TOKEN_REGEX.exec(line)) !== null) {
        if (match.index > cursor) {
            pushTextSegment(segments, line.slice(cursor, match.index));
        }

        const [, linkLabel, linkHref, boldText, bareUrl] = match;

        if (linkLabel !== undefined && linkHref !== undefined) {
            const safeLink = resolveSafeLink(linkHref);
            if (safeLink) {
                segments.push({
                    type: 'link',
                    value: linkLabel,
                    href: safeLink.href,
                    external: safeLink.external,
                });
            } else {
                pushTextSegment(segments, linkLabel);
            }
        } else if (boldText !== undefined) {
            segments.push({ type: 'bold', value: boldText });
        } else if (bareUrl !== undefined) {
            const cleanedUrl = bareUrl.replace(TRAILING_URL_PUNCTUATION_REGEX, '');
            const trailing = bareUrl.slice(cleanedUrl.length);
            const safeLink = resolveSafeLink(cleanedUrl);
            if (safeLink) {
                segments.push({
                    type: 'link',
                    value: safeLink.href,
                    href: safeLink.href,
                    external: true,
                });
            } else {
                pushTextSegment(segments, cleanedUrl);
            }
            pushTextSegment(segments, trailing);
        }

        cursor = match.index + match[0].length;
    }

    if (cursor < line.length) {
        pushTextSegment(segments, line.slice(cursor));
    }

    return segments;
}

export function parseReplySegments(text: string): TReplySegment[][] {
    if (!text) return [];
    return text.split(/\r?\n/).map(parseReplyLine);
}

interface IErrorShape {
    status?: number;
    code?: string;
    detailMessage?: string;
}

function extractErrorShape(error: unknown): IErrorShape {
    if (!error || typeof error !== 'object') {
        return {};
    }

    const record = error as Record<string, unknown>;
    const status = typeof record.status === 'number' ? record.status : undefined;

    const responseObj =
        record.response && typeof record.response === 'object'
            ? (record.response as Record<string, unknown>)
            : undefined;
    const nestedError =
        responseObj?.error && typeof responseObj.error === 'object'
            ? (responseObj.error as Record<string, unknown>)
            : undefined;

    const code =
        typeof record.code === 'string'
            ? record.code
            : typeof nestedError?.code === 'string'
              ? nestedError.code
              : undefined;

    const detailMessage =
        typeof nestedError?.message === 'string'
            ? nestedError.message
            : typeof record.statusText === 'string'
              ? record.statusText
              : typeof record.message === 'string'
                ? record.message
                : undefined;

    return { status, code, detailMessage };
}

export function mapChatHttpError(error: unknown): IChatErrorState {
    const { status, code, detailMessage } = extractErrorShape(error);

    if (
        status === 401 ||
        code === 'unauthorized' ||
        code === 'invalid_refresh_token' ||
        detailMessage === 'NO_REFRESH_TOKEN' ||
        detailMessage === 'INVALID_REFRESH_RESPONSE'
    ) {
        return {
            message: 'نشست کاربری شما منقضی شده است. لطفاً دوباره وارد شوید.',
            action: 'reauth',
        };
    }

    if (status === 404 || code === 'invalid_session' || code === 'session_not_found') {
        return {
            message: 'گفت‌وگوی فعلی معتبر نیست. لطفاً گفت‌وگوی جدیدی شروع کنید.',
            action: 'reset_session',
        };
    }

    if (status === 422 || code === 'validation_error') {
        if (detailMessage && /session/i.test(detailMessage)) {
            return {
                message: 'شناسه گفت‌وگو معتبر نیست. لطفاً گفت‌وگوی جدیدی شروع کنید.',
                action: 'reset_session',
            };
        }

        return {
            message: 'متن پیام معتبر نیست. لطفاً پیام خود را بررسی و دوباره ارسال کنید.',
            action: 'none',
        };
    }

    if (status === 429 || code === 'rate_limit_exceeded' || code === 'rate_limited') {
        return {
            message: 'تعداد پیام‌های ارسالی بیش از حد مجاز است. لطفاً چند لحظه بعد تلاش کنید.',
            action: 'retry',
        };
    }

    if (status === 503 || code === 'service_unavailable') {
        return {
            message: 'سرویس دستیار هوشمند موقتاً در دسترس نیست. لطفاً دوباره تلاش کنید.',
            action: 'retry',
        };
    }

    if (status !== undefined && status >= 500) {
        return {
            message: 'خطا در برقراری ارتباط با دستیار هوشمند. لطفاً دوباره تلاش کنید.',
            action: 'retry',
        };
    }

    return {
        message: 'خطا در ارسال پیام. لطفاً اتصال خود را بررسی کنید و دوباره تلاش کنید.',
        action: 'retry',
    };
}

function asRecord(value: unknown): Record<string, unknown> | null {
    return value && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

function pickNonEmptyString(
    record: Record<string, unknown>,
    keys: readonly string[],
): string | undefined {
    for (const key of keys) {
        const value = record[key];
        if (typeof value === 'string' && value.trim()) {
            return value.trim();
        }
    }
    return undefined;
}

function addSafeLink(
    links: IChatLinkItem[],
    seenHrefs: Set<string>,
    label: string,
    rawHref: string,
): void {
    const safeLink = resolveSafeLink(rawHref);
    if (!safeLink || seenHrefs.has(safeLink.href)) return;

    seenHrefs.add(safeLink.href);
    links.push({
        label,
        href: safeLink.href,
        external: safeLink.external,
    });
}

function extractLinkFromRecord(
    record: Record<string, unknown>,
    defaultLabel: string,
): { label: string; href: string } | null {
    const rawHref = pickNonEmptyString(record, [
        'href',
        'url',
        'link',
        'payment_url',
        'paymentUrl',
    ]);
    const label = pickNonEmptyString(record, ['label', 'title', 'name', 'text']) ?? defaultLabel;

    if (rawHref) {
        return { label, href: rawHref };
    }

    const facilityId = pickNonEmptyString(record, ['facility_id', 'facilityId']);
    if (facilityId) {
        return { label, href: `/facilities/${facilityId}` };
    }

    const reservationId = pickNonEmptyString(record, ['reservation_id', 'reservationId']);
    if (reservationId) {
        return { label, href: `/bookings/${reservationId}` };
    }

    return null;
}

export function extractChatActionLinks(data: IChatResponseData): IChatLinkItem[] {
    const links: IChatLinkItem[] = [];
    const seenHrefs = new Set<string>();

    const actionList = Array.isArray(data.action) ? data.action : [data.action];
    for (const entry of actionList) {
        const record = asRecord(entry);
        if (!record) continue;
        const extracted = extractLinkFromRecord(record, 'مشاهده');
        if (extracted) {
            addSafeLink(links, seenHrefs, extracted.label, extracted.href);
        }
    }

    const invoiceRecord = asRecord(data.invoice);
    if (invoiceRecord) {
        const extracted = extractLinkFromRecord(invoiceRecord, 'پرداخت صورتحساب');
        if (extracted) {
            addSafeLink(links, seenHrefs, extracted.label, extracted.href);
        }
    }

    if (Array.isArray(data.facilities)) {
        for (const facility of data.facilities) {
            const record = asRecord(facility);
            if (!record) continue;
            const rawHref = pickNonEmptyString(record, ['href', 'url', 'link']);
            const id = pickNonEmptyString(record, ['id', 'facility_id', 'facilityId']);
            const label = pickNonEmptyString(record, ['name', 'title']) ?? 'مشاهده مجموعه ورزشی';
            if (rawHref) {
                addSafeLink(links, seenHrefs, label, rawHref);
            } else if (id) {
                addSafeLink(links, seenHrefs, label, `/facilities/${id}`);
            }
        }
    }

    return links;
}

export function getTargetAuthScope(isAuthenticated: boolean): TChatAuthScope {
    return isAuthenticated ? 'authenticated' : 'guest';
}

export function canSendInConversation(
    conversation: IChatSessionState | null,
    isAuthenticated: boolean,
): boolean {
    if (!conversation || !conversation.sessionId) return false;
    return conversation.authScope === getTargetAuthScope(isAuthenticated);
}

export function reconcileConversationForAuth(
    stored: IChatSessionState | null,
    isAuthenticated: boolean,
    randomUuid?: () => string,
): IChatSessionState {
    const targetScope = getTargetAuthScope(isAuthenticated);

    if (stored && stored.authScope === targetScope && isValidUuid(stored.sessionId)) {
        return {
            sessionId: stored.sessionId,
            authScope: targetScope,
            messages: Array.isArray(stored.messages) ? stored.messages : [],
        };
    }

    return {
        sessionId: createChatConversationId(randomUuid),
        authScope: targetScope,
        messages: [],
    };
}

/**
 * Maps server conversation messages (`content`) to UI messages (`text`) while
 * preserving locally cached metadata (links, quickReplies, id, createdAt).
 */
export function hydrateChatMessages(
    serverMessages: readonly IChatServerMessage[],
    cachedMessages: readonly IChatMessage[] = [],
    options: { createId?: () => string; timestamp?: string } = {},
): IChatMessage[] {
    const createId = options.createId ?? createChatConversationId;
    const timestamp = options.timestamp ?? new Date().toISOString();
    const matchedCacheIndexes = new Set<number>();

    return serverMessages.map((serverMessage) => {
        const cachedIndex = cachedMessages.findIndex(
            (cached, index) =>
                !matchedCacheIndexes.has(index) &&
                cached.role === serverMessage.role &&
                cached.text === serverMessage.content,
        );

        if (cachedIndex >= 0) {
            matchedCacheIndexes.add(cachedIndex);
            const cached = cachedMessages[cachedIndex];
            return {
                ...cached,
                role: serverMessage.role,
                text: serverMessage.content,
            };
        }

        return {
            id: createId(),
            role: serverMessage.role,
            text: serverMessage.content,
            createdAt: timestamp,
        };
    });
}
