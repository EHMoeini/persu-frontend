'use client';

import { useMutation } from '@tanstack/react-query';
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
import { chatSessionStateSchema } from './chat.schema';

const CHAT_CONVERSATION_STORAGE_KEY = 'persu.chat.v1.conversation';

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

function persistConversation(state: IChatSessionState): void {
    safeSessionStorage.setItem(CHAT_CONVERSATION_STORAGE_KEY, JSON.stringify(state));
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
 * persistence, auth scope transitions, send/retry, and reset).
 */
export function useChatConversation() {
    const authStatus = useAuthStore((state) => state.status);
    const accessToken = useAuthStore((state) => state.accessToken);
    const isAuthenticated = authStatus === 'authenticated' && Boolean(accessToken);

    const [conversation, setConversation] = useState<IChatSessionState | null>(null);
    const [error, setError] = useState<IChatErrorState | null>(null);

    const lastFailedMessageRef = useRef<string | null>(null);
    const activeSessionIdRef = useRef<string>('');
    const currentScopeRef = useRef<TChatAuthScope | null>(null);
    const inFlightAuthSendRef = useRef(false);
    const preserveExpiredSessionRef = useRef(false);

    const { mutate: sendMutate, isPending: isSending } = useSendChatMessage();
    const { mutate: deleteMutate, isPending: isResetting } = useDeleteChatSession();

    const applyFreshConversation = useCallback((scope: TChatAuthScope) => {
        lastFailedMessageRef.current = null;
        inFlightAuthSendRef.current = false;
        preserveExpiredSessionRef.current = false;
        currentScopeRef.current = scope;
        setError(null);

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
            if (authStatus === 'loading' || isSending || isResetting) return;
            if (!canSendInConversation(conversation, isAuthenticated) || !conversation) return;

            const sessionId = conversation.sessionId;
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
        [authStatus, conversation, isAuthenticated, isResetting, isSending, sendMutate],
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
        if (!conversation || authStatus === 'loading' || isResetting || isSending) return;

        const targetScope = getTargetAuthScope(isAuthenticated);

        if (conversation.messages.length === 0) {
            applyFreshConversation(targetScope);
            return;
        }

        const sessionToDelete = conversation.sessionId;
        deleteMutate(sessionToDelete, {
            onSettled: () => {
                if (currentScopeRef.current !== targetScope) return;
                applyFreshConversation(targetScope);
            },
        });
    }, [
        applyFreshConversation,
        authStatus,
        conversation,
        deleteMutate,
        isAuthenticated,
        isResetting,
        isSending,
    ]);

    const clearError = useCallback(() => {
        setError(null);
    }, []);

    return {
        sessionId: conversation?.sessionId ?? '',
        messages: conversation?.messages ?? [],
        error,
        isSending,
        isResetting,
        isAuthLoading: authStatus === 'loading' || conversation === null,
        sendMessage,
        retryLastMessage,
        resetConversation,
        clearError,
    };
}
