'use client';

import { useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '@/constants/query-keys.constant';

import { getChatSession, listChatSessions } from './chat.client.endpoint';

export const CHAT_SESSIONS_LIMIT = 20;

/** Shared query options for one saved conversation (used by the hook and lazy fetch). */
export function chatSessionDetailQueryOptions(sessionId: string) {
    return {
        queryKey: QUERY_KEYS.CHAT_SESSION_DETAIL(sessionId),
        queryFn: () => getChatSession(sessionId),
        staleTime: 0,
        retry: false,
    };
}

/** GET api/chat/sessions query hook — saved conversations for the history drawer. */
export function useChatSessions(enabled = true) {
    return useQuery({
        queryKey: [...QUERY_KEYS.CHAT_SESSIONS, CHAT_SESSIONS_LIMIT],
        queryFn: () => listChatSessions(CHAT_SESSIONS_LIMIT),
        enabled,
        retry: false,
    });
}

/** GET api/chat/sessions/{session_id} query hook — loads a saved conversation. */
export function useLoadChatSession(sessionId: string | null) {
    return useQuery({
        ...chatSessionDetailQueryOptions(sessionId ?? ''),
        enabled: Boolean(sessionId),
    });
}
