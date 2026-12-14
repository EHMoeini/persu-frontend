'use client';

import { z } from 'zod';

import { EXTERNAL_ENDPOINTS } from '@/constants/endpoints.constant';
import { useAuthStore } from '@/stores/auth.store';
import { getOrCreateDeviceId } from '@/utils/device-id.util';
import { httpClient } from '@/utils/http/http-client';

import type { IChatRequest, IChatResponse } from './chat.models';
import { chatRequestSchema, chatResponseSchema } from './chat.schema';

function getChatRequestConfig(): {
    init?: RequestInit;
    opts: { auth: boolean; skipErrorRedirect: true };
} {
    if (Boolean(useAuthStore.getState().accessToken)) {
        return {
            opts: { auth: true, skipErrorRedirect: true },
        };
    }

    return {
        init: {
            headers: {
                'x-device-id': getOrCreateDeviceId(),
            },
        },
        opts: { auth: false, skipErrorRedirect: true },
    };
}

/** POST api/chat — sends a user message to آرنا (authenticated or guest via x-device-id). */
export async function sendChatMessage(input: IChatRequest): Promise<IChatResponse> {
    const payload = chatRequestSchema.parse(input);
    const { init, opts } = getChatRequestConfig();

    const response = await httpClient.post<unknown>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.CHAT}`,
        payload,
        init,
        opts,
    );

    return chatResponseSchema.parse(response);
}

/** DELETE api/chat/sessions/{session_id} — deletes a chat conversation on the server. */
export async function deleteChatSession(sessionId: string): Promise<void> {
    const validSessionId = z.uuid().parse(sessionId);
    const { init, opts } = getChatRequestConfig();

    await httpClient.delete<void>(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}${EXTERNAL_ENDPOINTS.CHAT_SESSION(validSessionId)}`,
        init,
        opts,
    );
}
