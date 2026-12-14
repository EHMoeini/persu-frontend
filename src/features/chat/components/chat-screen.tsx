'use client';

import { useChatConversation } from '../chat.hook';

import { ChatComposer } from './chat-composer';
import { ChatHeader } from './chat-header';
import { ChatMessageList } from './chat-message-list';

/** Fullscreen Arena assistant conversation screen (`/chat`). */
export function ChatScreen() {
    const {
        messages,
        error,
        isSending,
        isResetting,
        isAuthLoading,
        sendMessage,
        retryLastMessage,
        resetConversation,
    } = useChatConversation();

    return (
        <div className="flex min-h-dvh w-full flex-col">
            <ChatHeader
                onReset={resetConversation}
                isResetting={isResetting}
                isSending={isSending}
                isAuthLoading={isAuthLoading}
            />

            <main className="flex flex-1 flex-col">
                <ChatMessageList
                    messages={messages}
                    error={error}
                    isSending={isSending}
                    isResetting={isResetting}
                    isAuthLoading={isAuthLoading}
                    onSend={sendMessage}
                    onRetry={retryLastMessage}
                    onReset={resetConversation}
                />
            </main>

            <ChatComposer
                isSending={isSending}
                isAuthLoading={isAuthLoading}
                onSend={sendMessage}
            />
        </div>
    );
}
