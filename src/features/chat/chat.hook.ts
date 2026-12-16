'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import { QUERY_KEYS } from '@/constants/query-keys.constant';
import { useAuthStore } from '@/stores/auth.store';
import { safeSessionStorage } from '@/utils/safe-storage.util';

import { deleteChatSession, sendChatMessage } from './chat.client.endpoint';
import {
    MAX_CHAT_MESSAGE_LENGTH,
    canSendInConversation,
    createChatConversationId,
    extractChatActionLinks,
    getTargetAuthScope,
    hydrateChatMessages,
    isValidUuid,
    mapChatHttpError,
    reconcileConversationForAuth,
} from './chat.logic';
import type {
    IChatErrorState,
    IChatMessage,
    IChatRequest,
    IChatSessionState,
    TChatAuthScope,
} from './chat.models';
import { chatSessionDetailQueryOptions } from './chat.query';
import { chatMessageSchema, chatSessionStateSchema } from './chat.schema';

const CHAT_CONVERSATION_STORAGE_KEY = 'persu.chat.v1.conversation';
const CHAT_MESSAGE_CACHE_STORAGE_KEY = 'persu.chat.v1.messages';

function readStoredConversation(): IChatSessionState | null {
    const raw = safeSessionStorage.getItem(CHAT_CONVERSATION_STORAGE_KEY);
    if (!raw) return null;

    try {
        const parsedJson: unknown = JSON.parse(raw);
        const result = chatSessionStateSchema.safeParse(parsedJson);
        return result.success ? result.data : null;
    } catch {
        return null;
    }
}

function cacheKey(scope: TChatAuthScope, sessionId: string): string {
    return `${scope}:${sessionId}`;
}

function readMessageCache(): Record<string, IChatMessage[]> {
    const raw = safeSessionStorage.getItem(CHAT_MESSAGE_CACHE_STORAGE_KEY);
    if (!raw) return {};

    try {
        const parsedJson: unknown = JSON.parse(raw);
        if (!parsedJson || typeof parsedJson !== 'object' || Array.isArray(parsedJson)) {
            return {};
        }

        const cache: Record<string, IChatMessage[]> = {};
        for (const [key, value] of Object.entries(parsedJson)) {
            const result = chatMessageSchema.array().safeParse(value);
            if (result.success) cache[key] = result.data;
        }
        return cache;
    } catch {
        return {};
    }
}

function readCachedMessages(scope: TChatAuthScope, sessionId: string): IChatMessage[] {
    return readMessageCache()[cacheKey(scope, sessionId)] ?? [];
}

function persistCachedMessages(
    scope: TChatAuthScope,
    sessionId: string,
    messages: IChatMessage[],
): void {
    const cache = readMessageCache();
    const key = cacheKey(scope, sessionId);
    if (messages.length > 0) cache[key] = messages;
    else delete cache[key];
    safeSessionStorage.setItem(CHAT_MESSAGE_CACHE_STORAGE_KEY, JSON.stringify(cache));
}

function removeCachedMessages(scope: TChatAuthScope, sessionId: string): void {
    const cache = readMessageCache();
    delete cache[cacheKey(scope, sessionId)];
    safeSessionStorage.setItem(CHAT_MESSAGE_CACHE_STORAGE_KEY, JSON.stringify(cache));
}

function persistConversation(state: IChatSessionState): void {
    safeSessionStorage.setItem(CHAT_CONVERSATION_STORAGE_KEY, JSON.stringify(state));
    persistCachedMessages(state.authScope, state.sessionId, state.messages);
}

/** POST api/chat mutation hook (key and fn only per ARCHITECTURE.md §4). */
export function useSendChatMessage() {
    return useMutation({
        mutationKey: QUERY_KEYS.CHAT_MESSAGE,
        mutationFn: (input: IChatRequest) => sendChatMessage(input),
    });
}

/** DELETE api/chat/sessions/{session_id} mutation hook (key and fn only per ARCHITECTURE.md §4). */
export function useDeleteChatSession() {
    return useMutation({
        mutationKey: [...QUERY_KEYS.CHAT_SESSION, 'delete'],
        mutationFn: (sessionId: string) => deleteChatSession(sessionId),
    });
}

/**
 * Manages the active chat conversation (`sessionId`, `messages`, `safeSessionStorage`
 * persistence, auth scope transitions, send/retry, reset, saved-session switching,
 * and explicit deletion).
 */
export function useChatConversation() {
    const queryClient = useQueryClient();
    const authStatus = useAuthStore((state) => state.status);
    const accessToken = useAuthStore((state) => state.accessToken);
    const isAuthenticated = authStatus === 'authenticated' && Boolean(accessToken);

    const [conversation, setConversation] = useState<IChatSessionState | null>(null);
    const [error, setError] = useState<IChatErrorState | null>(null);
    const [isLoadingSession, setIsLoadingSession] = useState(false);
    const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);

    const lastFailedMessageRef = useRef<string | null>(null);
    const activeSessionIdRef = useRef<string>('');
    const currentScopeRef = useRef<TChatAuthScope | null>(null);
    const inFlightAuthSendRef = useRef(false);
    const preserveExpiredSessionRef = useRef(false);

    const { mutate: sendMutate, isPending: isSending } = useSendChatMessage();
    const { mutate: deleteMutate } = useDeleteChatSession();

    const applyFreshConversation = useCallback((scope: TChatAuthScope) => {
        lastFailedMessageRef.current = null;
        inFlightAuthSendRef.current = false;
        preserveExpiredSessionRef.current = false;
        currentScopeRef.current = scope;
        setError(null);
        setIsLoadingSession(false);

        const fresh: IChatSessionState = {
            sessionId: createChatConversationId(),
            authScope: scope,
            messages: [],
        };
        activeSessionIdRef.current = fresh.sessionId;
        persistConversation(fresh);
        setConversation(fresh);
    }, []);

    useEffect(() => {
        if (authStatus === 'loading') return;

        const targetScope = getTargetAuthScope(isAuthenticated);
        const isInitialHydration = currentScopeRef.current === null;
        const isScopeChange =
            currentScopeRef.current !== null && currentScopeRef.current !== targetScope;

        if (!isInitialHydration && !isScopeChange) return;

        // Preserve conversation, sessionId, and inline reauth error when an
        // in-flight authenticated send fails 401 refresh and clears the session.
        if (
            isScopeChange &&
            targetScope === 'guest' &&
            (inFlightAuthSendRef.current || preserveExpiredSessionRef.current)
        ) {
            preserveExpiredSessionRef.current = false;
            currentScopeRef.current = targetScope;
            return;
        }

        currentScopeRef.current = targetScope;

        if (isScopeChange) {
            lastFailedMessageRef.current = null;
            setError(null);
            setIsLoadingSession(false);
        }

        setConversation((previous) => {
            const base = isScopeChange ? previous : (previous ?? readStoredConversation());
            const reconciled = reconcileConversationForAuth(base, isAuthenticated);
            activeSessionIdRef.current = reconciled.sessionId;
            persistConversation(reconciled);
            return reconciled;
        });
    }, [authStatus, isAuthenticated]);

    const dispatchMessage = useCallback(
        (messageText: string, appendUserMessage: boolean) => {
            if (authStatus === 'loading' || isSending || deletingSessionId) return;
            if (!canSendInConversation(conversation, isAuthenticated) || !conversation) return;

            const sessionId = conversation.sessionId;
            const isFirstMessage = conversation.messages.length === 0;
            setError(null);

            if (appendUserMessage) {
                const userMessage: IChatMessage = {
                    id: createChatConversationId(),
                    role: 'user',
                    text: messageText,
                    createdAt: new Date().toISOString(),
                };

                setConversation((previous) => {
                    if (!previous || previous.sessionId !== sessionId) return previous;
                    const next: IChatSessionState = {
                        ...previous,
                        messages: [...previous.messages, userMessage],
                    };
                    persistConversation(next);
                    return next;
                });
            }

            inFlightAuthSendRef.current = isAuthenticated;
            preserveExpiredSessionRef.current = false;

            sendMutate(
                { session_id: sessionId, message: messageText },
                {
                    onSuccess: (response) => {
                        inFlightAuthSendRef.current = false;
                        preserveExpiredSessionRef.current = false;

                        if (activeSessionIdRef.current !== sessionId) return;

                        lastFailedMessageRef.current = null;
                        setError(null);

                        if (isFirstMessage) {
                            void queryClient.invalidateQueries({
                                queryKey: QUERY_KEYS.CHAT_SESSIONS,
                            });
                        }

                        const links = extractChatActionLinks(response.data);
                        const assistantMessage: IChatMessage = {
                            id: createChatConversationId(),
                            role: 'assistant',
                            text: response.data.reply,
                            createdAt: new Date().toISOString(),
                            quickReplies: response.data.quick_replies?.length
                                ? response.data.quick_replies
                                : undefined,
                            links: links.length > 0 ? links : undefined,
                        };

                        setConversation((previous) => {
                            if (!previous || previous.sessionId !== sessionId) return previous;
                            const next: IChatSessionState = {
                                ...previous,
                                messages: [...previous.messages, assistantMessage],
                            };
                            persistConversation(next);
                            return next;
                        });
                    },
                    onError: (err) => {
                        const mapped = mapChatHttpError(err);
                        if (inFlightAuthSendRef.current && mapped.action === 'reauth') {
                            preserveExpiredSessionRef.current = true;
                        }
                        inFlightAuthSendRef.current = false;

                        if (activeSessionIdRef.current !== sessionId) return;

                        lastFailedMessageRef.current = messageText;
                        setError(mapped);
                    },
                },
            );
        },
        [
            authStatus,
            conversation,
            deletingSessionId,
            isAuthenticated,
            isSending,
            queryClient,
            sendMutate,
        ],
    );

    const sendMessage = useCallback(
        (text: string) => {
            const trimmed = text.trim();
            if (!trimmed || trimmed.length > MAX_CHAT_MESSAGE_LENGTH) return;
            dispatchMessage(trimmed, true);
        },
        [dispatchMessage],
    );

    const retryLastMessage = useCallback(() => {
        const lastFailed = lastFailedMessageRef.current;
        if (!lastFailed) return;
        dispatchMessage(lastFailed, false);
    }, [dispatchMessage]);

    const resetConversation = useCallback(() => {
        if (!conversation || authStatus === 'loading' || isSending || deletingSessionId) return;
        applyFreshConversation(getTargetAuthScope(isAuthenticated));
    }, [
        applyFreshConversation,
        authStatus,
        conversation,
        deletingSessionId,
        isAuthenticated,
        isSending,
    ]);

    const selectSession = useCallback(
        async (sessionId: string) => {
            if (
                authStatus === 'loading' ||
                isLoadingSession ||
                isSending ||
                deletingSessionId ||
                !isValidUuid(sessionId)
            ) {
                return;
            }

            if (conversation?.sessionId === sessionId) return;

            const targetScope = getTargetAuthScope(isAuthenticated);
            setIsLoadingSession(true);
            setError(null);

            try {
                const loadedSession = await queryClient.fetchQuery(
                    chatSessionDetailQueryOptions(sessionId),
                );
                if (currentScopeRef.current !== targetScope) return;

                const cachedMessages = readCachedMessages(targetScope, sessionId);
                const messages = hydrateChatMessages(loadedSession.data.messages, cachedMessages, {
                    timestamp: loadedSession.data.updated_at,
                });
                const next: IChatSessionState = {
                    sessionId: loadedSession.session_id,
                    authScope: targetScope,
                    messages,
                };

                lastFailedMessageRef.current = null;
                inFlightAuthSendRef.current = false;
                preserveExpiredSessionRef.current = false;
                activeSessionIdRef.current = next.sessionId;
                setConversation(next);
                persistConversation(next);
            } catch (err) {
                if (currentScopeRef.current === targetScope) {
                    setError(mapChatHttpError(err));
                }
            } finally {
                setIsLoadingSession(false);
            }
        },
        [
            authStatus,
            conversation,
            deletingSessionId,
            isAuthenticated,
            isLoadingSession,
            isSending,
            queryClient,
        ],
    );

    const deleteSession = useCallback(
        (sessionId: string) => {
            if (
                authStatus === 'loading' ||
                isLoadingSession ||
                isSending ||
                deletingSessionId ||
                !isValidUuid(sessionId)
            ) {
                return;
            }

            const targetScope = getTargetAuthScope(isAuthenticated);
            setDeletingSessionId(sessionId);

            deleteMutate(sessionId, {
                onSuccess: () => {
                    removeCachedMessages(currentScopeRef.current ?? targetScope, sessionId);
                    queryClient.removeQueries({
                        queryKey: QUERY_KEYS.CHAT_SESSION_DETAIL(sessionId),
                        exact: true,
                    });
                    void queryClient.invalidateQueries({
                        queryKey: QUERY_KEYS.CHAT_SESSIONS,
                    });

                    if (activeSessionIdRef.current === sessionId) {
                        applyFreshConversation(targetScope);
                    }
                },
                onError: (err) => {
                    setError(mapChatHttpError(err));
                },
                onSettled: () => {
                    setDeletingSessionId(null);
                },
            });
        },
        [
            applyFreshConversation,
            authStatus,
            deleteMutate,
            deletingSessionId,
            isAuthenticated,
            isLoadingSession,
            isSending,
            queryClient,
        ],
    );

    const clearError = useCallback(() => {
        setError(null);
    }, []);

    return {
        sessionId: conversation?.sessionId ?? '',
        messages: conversation?.messages ?? [],
        error,
        isSending,
        isLoadingSession,
        deletingSessionId,
        isAuthLoading: authStatus === 'loading' || conversation === null,
        sendMessage,
        retryLastMessage,
        resetConversation,
        selectSession,
        deleteSession,
        clearError,
    };
}
