import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AuthSectionHeader } from '@/components/auth/auth-section-header';
import { Card } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/link-button';
import { buildAuthHref, sanitizeRedirectPath } from '@/features/auth/auth.logic';
import { parsePhone } from '@/features/auth/auth.phone';

export const metadata: Metadata = {
    title: 'فراموشی کلمه عبور | پرسو',
};

type TForgotPasswordPageProps = {
    searchParams: Promise<{ phone?: string; redirect?: string }>;
};

export default function ForgotPasswordPage({ searchParams }: TForgotPasswordPageProps) {
    return (
        <div className="flex flex-col px-5 pt-8">
            <AuthSectionHeader
                icon="/assets/icons/lock.svg"
                title="فراموشی کلمه عبور"
                subtitle="بازیابی کلمه عبور به‌زودی در دسترس قرار می‌گیرد."
            />

            <Suspense fallback={null}>
                <ForgotPasswordCard searchParams={searchParams} />
            </Suspense>
        </div>
    );
}

async function ForgotPasswordCard({ searchParams }: TForgotPasswordPageProps) {
    const { phone, redirect: rawRedirect } = await searchParams;
    const parsedPhone = phone ? parsePhone(phone) : null;
    const redirectTarget = sanitizeRedirectPath(rawRedirect);
    const backHref = parsedPhone
        ? buildAuthHref('/login', { phone: parsedPhone, redirect: redirectTarget })
        : buildAuthHref('/user-check', { redirect: redirectTarget });

    return (
        <Card className="flex flex-col items-center gap-4 p-4">
            <p className="text-center text-sm leading-6 text-foreground-muted">
                این بخش در حال آماده‌سازی است.
            </p>
            <LinkButton href={backHref} variant="soft" size="sm">
                بازگشت به ورود
            </LinkButton>
        </Card>
    );
}
