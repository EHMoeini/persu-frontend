import { z } from 'zod';

import { MAX_CHAT_MESSAGE_LENGTH } from './chat.logic';
import type {
    IChatLinkItem,
    IChatMessage,
    IChatRequest,
    IChatResponse,
    IChatResponseData,
    IChatServerMessage,
    IChatSessionDetailData,
    IChatSessionDetailResponse,
    IChatSessionsResponse,
    IChatSessionState,
    IChatSessionSummary,
} from './chat.models';

const optionalStringSchema = z
    .string()
    .nullish()
    .transform((value) => value ?? undefined);

const optionalStringArraySchema = z
    .array(z.string())
    .nullish()
    .transform((value) => value ?? undefined);

const optionalUnknownArraySchema = z
    .array(z.unknown())
    .nullish()
    .transform((value) => value ?? undefined);

export const chatRequestSchema: z.ZodType<IChatRequest> = z.object({
    session_id: z.uuid(),
    message: z.string().trim().min(1).max(MAX_CHAT_MESSAGE_LENGTH),
});

export const chatResponseDataSchema: z.ZodType<IChatResponseData> = z.object({
    reply: z.string(),
    intent: optionalStringSchema,
    match_type: optionalStringSchema,
    facilities: optionalUnknownArraySchema,
    booking_status: optionalStringSchema,
    action: z.unknown().optional(),
    invoice: z.unknown().optional(),
    quick_replies: optionalStringArraySchema,
    llm_status: z.unknown().optional(),
});

export const chatResponseSchema: z.ZodType<IChatResponse> = z.object({
    status: z.literal('success'),
    session_id: z.string().min(1),
    data: chatResponseDataSchema,
});

const chatLinkItemSchema: z.ZodType<IChatLinkItem> = z.object({
    label: z.string(),
    href: z.string(),
    external: z.boolean().optional(),
});

export const chatMessageSchema: z.ZodType<IChatMessage> = z.object({
    id: z.string().min(1),
    role: z.enum(['user', 'assistant']),
    text: z.string(),
    createdAt: z.string(),
    quickReplies: z.array(z.string()).optional(),
    links: z.array(chatLinkItemSchema).optional(),
});

export const chatSessionStateSchema: z.ZodType<IChatSessionState> = z.object({
    sessionId: z.uuid(),
    authScope: z.enum(['authenticated', 'guest']),
    messages: z.array(chatMessageSchema),
});

export const chatSessionSummarySchema: z.ZodType<IChatSessionSummary> = z.object({
    session_id: z.uuid(),
    title: z.string(),
    updated_at: z.string(),
    message_count: z.number(),
    preview: z.string(),
});

export const chatSessionsResponseSchema: z.ZodType<IChatSessionsResponse> = z.object({
    status: z.literal('success'),
    sessions: z.array(chatSessionSummarySchema),
});

export const chatServerMessageSchema: z.ZodType<IChatServerMessage> = z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string(),
});

export const chatSessionDetailDataSchema: z.ZodType<IChatSessionDetailData> = z.object({
    title: z.string(),
    updated_at: z.string(),
    messages: z.array(chatServerMessageSchema),
    facilities: optionalUnknownArraySchema,
});

export const chatSessionDetailResponseSchema: z.ZodType<IChatSessionDetailResponse> = z.object({
    status: z.literal('success'),
    session_id: z.string().min(1),
    data: chatSessionDetailDataSchema,
});
