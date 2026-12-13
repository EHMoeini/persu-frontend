import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { buildAuthHref, sanitizeRedirectPath } from '@/features/auth/auth.logic';
import { parsePhone } from '@/features/auth/auth.phone';
import { LoginFlow } from '@/features/auth/components/login-flow';

export const metadata: Metadata = {
    title: 'ورود به حساب کاربری | پرسو',
};

type TLoginPageProps = {
    searchParams: Promise<{ phone?: string; redirect?: string }>;
};

export default function LoginPage({ searchParams }: TLoginPageProps) {
    return (
        <div className="flex flex-col px-5 pt-8">
            <Suspense fallback={null}>
                <LoginContent searchParams={searchParams} />
            </Suspense>
        </div>
    );
}

async function LoginContent({ searchParams }: TLoginPageProps) {
    const { phone, redirect: rawRedirect } = await searchParams;
    const parsedPhone = phone ? parsePhone(phone) : null;
    const redirectTarget = sanitizeRedirectPath(rawRedirect);

    if (!parsedPhone) {
        redirect(buildAuthHref('/user-check', { redirect: redirectTarget }));
    }

    return <LoginFlow phone={parsedPhone} redirectTo={redirectTarget ?? undefined} />;
}
