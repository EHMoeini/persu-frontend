'use client';

import { useState } from 'react';

import { useChatConversation } from '../chat.hook';

import { ChatComposer } from './chat-composer';
import { ChatHeader } from './chat-header';
import { ChatHistorySheet } from './chat-history-sheet';
import { ChatMessageList } from './chat-message-list';

/** Fullscreen Arena assistant conversation screen (`/chat`). */
export function ChatScreen() {
    const {
        sessionId,
        messages,
        error,
        isSending,
        isLoadingSession,
        deletingSessionId,
        isAuthLoading,
        sendMessage,
        retryLastMessage,
        resetConversation,
        selectSession,
        deleteSession,
    } = useChatConversation();
    const [isHistoryOpen, setHistoryOpen] = useState(false);
    const busyLoading = isAuthLoading || isLoadingSession;

    return (
        <div className="flex min-h-dvh w-full flex-col">
            <ChatHeader
                onReset={resetConversation}
                onOpenHistory={() => setHistoryOpen(true)}
                isSending={isSending}
                isAuthLoading={busyLoading}
            />

            <main className="flex flex-1 flex-col">
                <ChatMessageList
                    messages={messages}
                    error={error}
                    isSending={isSending}
                    isAuthLoading={busyLoading}
                    onSend={sendMessage}
                    onRetry={retryLastMessage}
                    onReset={resetConversation}
                />
            </main>

            <ChatComposer isSending={isSending} isAuthLoading={busyLoading} onSend={sendMessage} />

            <ChatHistorySheet
                open={isHistoryOpen}
                onClose={() => setHistoryOpen(false)}
                activeSessionId={sessionId}
                deletingSessionId={deletingSessionId}
                isBusy={isSending || busyLoading}
                onSelectSession={selectSession}
                onDeleteSession={deleteSession}
            />
        </div>
    );
}
