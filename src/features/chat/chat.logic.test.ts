import { describe, expect, test } from 'bun:test';

import {
    MAX_CHAT_MESSAGE_LENGTH,
    canSendInConversation,
    createChatConversationId,
    extractChatActionLinks,
    hydrateChatMessages,
    isValidUuid,
    mapChatHttpError,
    parseReplySegments,
    reconcileConversationForAuth,
} from './chat.logic';
import type { IChatMessage, IChatSessionState } from './chat.models';
import {
    chatRequestSchema,
    chatResponseSchema,
    chatSessionDetailResponseSchema,
    chatSessionStateSchema,
    chatSessionsResponseSchema,
} from './chat.schema';

describe('UUID helpers', () => {
    test('isValidUuid validates standard UUID strings and rejects invalid ones', () => {
        expect(isValidUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
        expect(isValidUuid('550E8400-E29B-41D4-A716-446655440000')).toBe(true);
        expect(isValidUuid('')).toBe(false);
        expect(isValidUuid('not-a-uuid')).toBe(false);
        expect(isValidUuid('550e8400-e29b-41d4-a716-44665544000')).toBe(false);
        expect(isValidUuid('550e8400e29b41d4a716446655440000')).toBe(false);
    });

    test('createChatConversationId uses injected generator when valid and falls back to valid UUID', () => {
        const fixed = '123e4567-e89b-42d3-a456-426614174000';
        expect(createChatConversationId(() => fixed)).toBe(fixed);

        const generated = createChatConversationId();
        expect(isValidUuid(generated)).toBe(true);

        const fallback = createChatConversationId(() => 'invalid');
        expect(isValidUuid(fallback)).toBe(true);
    });
});

describe('parseReplySegments', () => {
    test('parses plain text, bold spans, and line breaks', () => {
        expect(parseReplySegments('سلام!\n**مجموعه انقلاب** باز است.')).toEqual([
            [{ type: 'text', value: 'سلام!' }],
            [
                { type: 'bold', value: 'مجموعه انقلاب' },
                { type: 'text', value: ' باز است.' },
            ],
        ]);
    });

    test('preserves empty lines and unclosed bold markers safely', () => {
        expect(parseReplySegments('خط اول\n\nمتن **ناتمام')).toEqual([
            [{ type: 'text', value: 'خط اول' }],
            [],
            [{ type: 'text', value: 'متن **ناتمام' }],
        ]);
    });

    test('parses internal markdown links, external markdown links, and bare URLs', () => {
        expect(
            parseReplySegments(
                'جزئیات در [صفحه مجموعه](/facilities/abc-1) و [پرداخت](https://pay.example.com/1) یا https://persu.ir/help.',
            ),
        ).toEqual([
            [
                { type: 'text', value: 'جزئیات در ' },
                {
                    type: 'link',
                    value: 'صفحه مجموعه',
                    href: '/facilities/abc-1',
                    external: false,
                },
                { type: 'text', value: ' و ' },
                {
                    type: 'link',
                    value: 'پرداخت',
                    href: 'https://pay.example.com/1',
                    external: true,
                },
                { type: 'text', value: ' یا ' },
                {
                    type: 'link',
                    value: 'https://persu.ir/help',
                    href: 'https://persu.ir/help',
                    external: true,
                },
                { type: 'text', value: '.' },
            ],
        ]);
    });

    test('rejects unsafe javascript/data/protocol-relative markdown links as plain text', () => {
        expect(
            parseReplySegments(
                '[کلیک](javascript:alert(1)) و [دیگر](//evil.com) و [داده](data:text/html,hi)',
            ),
        ).toEqual([[{ type: 'text', value: 'کلیک و دیگر و داده' }]]);
    });
});

describe('mapChatHttpError', () => {
    test('maps 401 and refresh errors to reauth action', () => {
        expect(mapChatHttpError({ status: 401, code: 'unauthorized' }).action).toBe('reauth');
        expect(mapChatHttpError({ status: 403, code: 'invalid_refresh_token' }).action).toBe(
            'reauth',
        );
        expect(mapChatHttpError(new Error('NO_REFRESH_TOKEN')).action).toBe('reauth');
    });

    test('maps 422 validation errors appropriately', () => {
        expect(
            mapChatHttpError({
                status: 422,
                code: 'validation_error',
                response: { error: { code: 'validation_error', message: 'message too long' } },
            }).action,
        ).toBe('none');

        expect(
            mapChatHttpError({
                status: 422,
                code: 'validation_error',
                response: { error: { code: 'validation_error', message: 'Invalid session_id' } },
            }).action,
        ).toBe('reset_session');
    });

    test('maps 404 or invalid_session to reset_session action', () => {
        expect(mapChatHttpError({ status: 404 }).action).toBe('reset_session');
        expect(mapChatHttpError({ status: 400, code: 'invalid_session' }).action).toBe(
            'reset_session',
        );
    });

    test('maps 429, 503, 5xx, and unknown network errors to retry action', () => {
        expect(mapChatHttpError({ status: 429 }).action).toBe('retry');
        expect(mapChatHttpError({ status: 503 }).action).toBe('retry');
        expect(mapChatHttpError({ status: 500 }).action).toBe('retry');
        expect(mapChatHttpError(new Error('Network failure')).action).toBe('retry');
    });
});

describe('extractChatActionLinks', () => {
    test('extracts deduplicated safe links from facilities, action, and invoice', () => {
        const links = extractChatActionLinks({
            reply: 'نتایج یافت شد.',
            facilities: [
                { id: 'fac-1', name: 'مجموعه آزادی' },
                { id: 'fac-1', name: 'مجموعه آزادی تکراری' },
                { facility_id: 'fac-2', title: 'سالن انقلاب' },
            ],
            action: {
                label: 'مشاهده رزرو',
                href: '/bookings/res-9',
            },
            invoice: {
                payment_url: 'https://gateway.example.com/pay/42',
            },
        });

        expect(links).toEqual([
            { label: 'مشاهده رزرو', href: '/bookings/res-9', external: false },
            {
                label: 'پرداخت صورتحساب',
                href: 'https://gateway.example.com/pay/42',
                external: true,
            },
            { label: 'مجموعه آزادی', href: '/facilities/fac-1', external: false },
            { label: 'سالن انقلاب', href: '/facilities/fac-2', external: false },
        ]);
    });

    test('ignores unsafe links in structured payloads', () => {
        const links = extractChatActionLinks({
            reply: 'سلام',
            action: { label: 'بد', url: 'javascript:alert(1)' },
            invoice: { url: '//evil.com/phish' },
        });

        expect(links).toEqual([]);
    });
});

describe('reconcileConversationForAuth', () => {
    const validSessionId = '550e8400-e29b-41d4-a716-446655440000';
    const storedGuest: IChatSessionState = {
        sessionId: validSessionId,
        authScope: 'guest',
        messages: [
            {
                id: 'msg-1',
                role: 'user',
                text: 'سلام',
                createdAt: '2026-12-14T10:00:00.000Z',
            },
        ],
    };

    test('keeps existing conversation when authScope matches and sessionId is valid', () => {
        const result = reconcileConversationForAuth(storedGuest, false);
        expect(result).toEqual(storedGuest);
    });

    test('resets sessionId and messages when switching between guest and authenticated', () => {
        const result = reconcileConversationForAuth(storedGuest, true);
        expect(result.authScope).toBe('authenticated');
        expect(result.messages).toEqual([]);
        expect(isValidUuid(result.sessionId)).toBe(true);
        expect(result.sessionId).not.toBe(validSessionId);
    });

    test('creates a fresh conversation when stored is null or has invalid sessionId', () => {
        const fromNull = reconcileConversationForAuth(null, false);
        expect(fromNull.authScope).toBe('guest');
        expect(fromNull.messages).toEqual([]);
        expect(isValidUuid(fromNull.sessionId)).toBe(true);

        const fromInvalid = reconcileConversationForAuth(
            { ...storedGuest, sessionId: 'bad-id' },
            false,
        );
        expect(isValidUuid(fromInvalid.sessionId)).toBe(true);
        expect(fromInvalid.messages).toEqual([]);
    });

    test('canSendInConversation blocks sending when conversation authScope mismatches current auth state', () => {
        const authedConversation: IChatSessionState = {
            sessionId: validSessionId,
            authScope: 'authenticated',
            messages: [],
        };

        expect(canSendInConversation(null, false)).toBe(false);
        expect(canSendInConversation(storedGuest, false)).toBe(true);
        expect(canSendInConversation(authedConversation, true)).toBe(true);
        expect(canSendInConversation(authedConversation, false)).toBe(false);
        expect(canSendInConversation(storedGuest, true)).toBe(false);
    });
});

describe('hydrateChatMessages', () => {
    test('maps server content to text and preserves cached metadata by role/content', () => {
        const cached: IChatMessage[] = [
            {
                id: 'cached-user-1',
                role: 'user',
                text: 'سلام',
                createdAt: '2026-12-14T10:00:00.000Z',
            },
            {
                id: 'cached-assistant-1',
                role: 'assistant',
                text: 'سلام! چطور کمکتون کنم؟',
                createdAt: '2026-12-14T10:00:02.000Z',
                quickReplies: ['استخر', 'سالن فوتسال'],
                links: [{ label: 'مشاهده', href: '/facilities/fac-1', external: false }],
            },
        ];

        let freshCounter = 0;
        const result = hydrateChatMessages(
            [
                { role: 'user', content: 'سلام' },
                { role: 'assistant', content: 'سلام! چطور کمکتون کنم؟' },
                { role: 'user', content: 'استخر نزدیک کجاست؟' },
            ],
            cached,
            {
                createId: () => `fresh-${(freshCounter += 1)}`,
                timestamp: '2026-12-15T08:00:00.000Z',
            },
        );

        expect(result).toEqual([
            cached[0],
            cached[1],
            {
                id: 'fresh-1',
                role: 'user',
                text: 'استخر نزدیک کجاست؟',
                createdAt: '2026-12-15T08:00:00.000Z',
            },
        ]);
    });

    test('works with no cached messages and only maps content to text', () => {
        let freshCounter = 0;
        const result = hydrateChatMessages([{ role: 'assistant', content: 'سلام' }], [], {
            createId: () => `fresh-${(freshCounter += 1)}`,
            timestamp: '2026-12-15T08:00:00.000Z',
        });

        expect(result).toEqual([
            {
                id: 'fresh-1',
                role: 'assistant',
                text: 'سلام',
                createdAt: '2026-12-15T08:00:00.000Z',
            },
        ]);
    });
});

describe('chat Zod schemas', () => {
    test('chatRequestSchema validates UUID session_id and 1..1500 char message', () => {
        expect(MAX_CHAT_MESSAGE_LENGTH).toBe(1500);
        expect(
            chatRequestSchema.safeParse({
                session_id: '550e8400-e29b-41d4-a716-446655440000',
                message: 'سلام آرنا',
            }).success,
        ).toBe(true);

        expect(
            chatRequestSchema.safeParse({
                session_id: 'not-uuid',
                message: 'سلام',
            }).success,
        ).toBe(false);

        expect(
            chatRequestSchema.safeParse({
                session_id: '550e8400-e29b-41d4-a716-446655440000',
                message: '   ',
            }).success,
        ).toBe(false);

        expect(
            chatRequestSchema.safeParse({
                session_id: '550e8400-e29b-41d4-a716-446655440000',
                message: 'آ'.repeat(MAX_CHAT_MESSAGE_LENGTH + 1),
            }).success,
        ).toBe(false);
    });

    test('chatResponseSchema accepts valid API response and normalizes nullable optional fields', () => {
        const parsed = chatResponseSchema.parse({
            status: 'success',
            session_id: '550e8400-e29b-41d4-a716-446655440000',
            data: {
                reply: 'سلام! چطور کمکتون کنم؟',
                intent: null,
                facilities: null,
                quick_replies: ['سالن فوتسال', 'استخر'],
            },
        });

        expect(parsed.data.reply).toBe('سلام! چطور کمکتون کنم؟');
        expect(parsed.data.intent).toBeUndefined();
        expect(parsed.data.facilities).toBeUndefined();
        expect(parsed.data.quick_replies).toEqual(['سالن فوتسال', 'استخر']);
    });

    test('chatSessionStateSchema validates stored session state', () => {
        expect(
            chatSessionStateSchema.safeParse({
                sessionId: '550e8400-e29b-41d4-a716-446655440000',
                authScope: 'guest',
                messages: [],
            }).success,
        ).toBe(true);

        expect(
            chatSessionStateSchema.safeParse({
                sessionId: 'invalid',
                authScope: 'guest',
                messages: [],
            }).success,
        ).toBe(false);
    });

    test('sessions list schema parses saved conversation summaries', () => {
        const parsed = chatSessionsResponseSchema.parse({
            status: 'success',
            sessions: [
                {
                    session_id: '550e8400-e29b-41d4-a716-446655440000',
                    title: 'جستجوی سالن فوتسال',
                    updated_at: '2026-12-15T08:00:00.000Z',
                    message_count: 4,
                    preview: 'سالن فوتسال در تهران',
                },
            ],
        });

        expect(parsed.sessions).toHaveLength(1);
        expect(parsed.sessions[0].message_count).toBe(4);
    });

    test('session detail schema parses messages and normalizes nullable facilities', () => {
        const parsed = chatSessionDetailResponseSchema.parse({
            status: 'success',
            session_id: '550e8400-e29b-41d4-a716-446655440000',
            data: {
                title: 'جستجوی سالن فوتسال',
                updated_at: '2026-12-15T08:00:00.000Z',
                messages: [
                    { role: 'user', content: 'سلام' },
                    { role: 'assistant', content: 'سلام! چطور کمکتون کنم؟' },
                ],
                facilities: null,
            },
        });

        expect(parsed.data.messages).toEqual([
            { role: 'user', content: 'سلام' },
            { role: 'assistant', content: 'سلام! چطور کمکتون کنم؟' },
        ]);
        expect(parsed.data.facilities).toBeUndefined();
    });
});
