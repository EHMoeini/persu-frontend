'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import { QUERY_KEYS } from '@/constants/query-keys.constant';
import { useAuthStore } from '@/stores/auth.store';
import { isHttpError } from '@/utils/http/http-core';
import { safeSessionStorage } from '@/utils/safe-storage.util';

import {
    checkUser,
    loginWithPassword,
    logout,
    registerAccount,
    sendOtp,
    verifyOtp,
} from './auth.client.endpoint';
import { buildAuthHref, sanitizeRedirectPath } from './auth.logic';
import type { IAuthResponse } from './auth.models';
import type { NationalPhone } from './auth.phone';

const RESEND_SECONDS = 105;
const OTP_SENT_KEY_PREFIX = 'persu.otp.v1.sent.';

type TApplySessionInput = IAuthResponse & { redirect?: string | null };

/** Persists the session, caches the user, and completes profile or redirects. */
export function useApplySession() {
    const router = useRouter();
    const queryClient = useQueryClient();

    return useCallback(
        (session: TApplySessionInput, redirect?: string | null) => {
            useAuthStore.getState().setSession(session);
            queryClient.setQueryData(QUERY_KEYS.AUTH_SESSION, session.user);
            queryClient.setQueryData(QUERY_KEYS.PROFILE, { user: session.user });

            const target = sanitizeRedirectPath(
                redirect !== undefined ? redirect : session.redirect,
            );
            if (!session.user.nickName?.trim()) {
                router.replace(buildAuthHref('/complete-profile', { redirect: target }));
                return;
            }

            router.replace(target ?? '/');
        },
        [queryClient, router],
    );
}

/** Runs the account-existence check for a phone number. */
export function useUserCheck() {
    return useMutation({ mutationFn: checkUser });
}

/** Creates an account, stores the returned session, and redirects. */
export function useRegisterAccount(redirect?: string | null) {
    const applySession = useApplySession();
    return useMutation({
        mutationFn: registerAccount,
        onSuccess: (session) => applySession(session, redirect),
    });
}

/** Verifies an OTP, stores the returned session, and completes profile or redirects. */
export function useVerifyOtp(redirect?: string | null) {
    const applySession = useApplySession();
    return useMutation({
        mutationFn: verifyOtp,
        onSuccess: (session) => applySession(session, redirect),
    });
}

/** (Re)sends the OTP for a phone number. */
export function useSendOtp() {
    return useMutation({ mutationFn: sendOtp });
}

/** Authenticates a phone number with its password. */
export function useLoginWithPassword(redirect?: string | null) {
    const applySession = useApplySession();
    return useMutation({
        mutationFn: loginWithPassword,
        onSuccess: (session) => applySession(session, redirect),
    });
}

/** Revokes the refresh-token family and clears local auth state. */
export function useLogout() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async () => {
            const refreshToken = useAuthStore.getState().refreshToken;
            if (!refreshToken) return;

            await logout(refreshToken);
        },
        onSettled: () => {
            useAuthStore.getState().clearSession();
            queryClient.removeQueries({ queryKey: QUERY_KEYS.PROFILE });
            queryClient.setQueryData(QUERY_KEYS.AUTH_SESSION, null);
            // Full replace so the profile guard cannot race us back to /user-check.
            window.location.replace('/');
        },
    });
}

type TOtpFlowOptions = {
    /** Send the code when the flow mounts; guarded against Strict Mode. */
    autoSend?: boolean;
    /** Safe post-auth redirect target preserved across the OTP flow. */
    redirect?: string | null;
};

/** Shared OTP send/verify/countdown logic for login and the OTP screen. */
export function useOtpFlow(phone: NationalPhone, options: TOtpFlowOptions = {}) {
    const [code, setCode] = useState('');
    const [countdown, setCountdown] = useState(RESEND_SECONDS);
    const autoSentRef = useRef(false);
    const verify = useVerifyOtp(options.redirect);
    const send = useSendOtp();
    const sentKey = `${OTP_SENT_KEY_PREFIX}${phone}`;

    useEffect(() => {
        const id = setInterval(
            () => setCountdown((seconds) => (seconds > 0 ? seconds - 1 : 0)),
            1000,
        );

        return () => clearInterval(id);
    }, []);

    const sendCode = useCallback(
        (force = false) => {
            if (send.isPending) return;

            if (!force) {
                const lastSentAt = Number(safeSessionStorage.getItem(sentKey) ?? 0);
                if (lastSentAt > 0 && Date.now() - lastSentAt < 60_000) return;
            }

            send.mutate(
                { phone },
                {
                    onSuccess: () => {
                        safeSessionStorage.setItem(sentKey, String(Date.now()));
                        setCountdown(RESEND_SECONDS);
                    },
                    onError: (error) => {
                        safeSessionStorage.removeItem(sentKey);
                        if (!isHttpError(error) || error.code !== 'rate_limited') {
                            setCountdown(0);
                        }
                    },
                },
            );
        },
        [phone, send, sentKey],
    );

    useEffect(() => {
        if (!options.autoSend || autoSentRef.current) return;

        autoSentRef.current = true;
        sendCode();
    }, [options.autoSend, sendCode]);

    const submit = useCallback(
        (nextCode: string) => {
            if (nextCode.length !== 6 || verify.isPending) return;

            verify.mutate({ phone, code: nextCode });
        },
        [phone, verify],
    );

    const updateCode = useCallback(
        (nextCode: string) => {
            setCode(nextCode);
            if (nextCode.length === 6) submit(nextCode);
        },
        [submit],
    );

    const resend = useCallback(() => {
        if (countdown > 0) return;

        sendCode(true);
    }, [countdown, sendCode]);

    return {
        code,
        setCode: updateCode,
        submit,
        countdown,
        resend,
        verify,
        send,
    };
}
