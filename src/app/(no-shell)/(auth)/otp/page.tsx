import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { AuthSectionHeader } from '@/components/auth/auth-section-header';
import { buildAuthHref, sanitizeRedirectPath } from '@/features/auth/auth.logic';
import { parsePhone } from '@/features/auth/auth.phone';
import { OtpForm } from '@/features/auth/components/otp-form';

export const metadata: Metadata = {
    title: 'تایید شماره موبایل | پرسو',
};

type TOtpPageProps = {
    searchParams: Promise<{ phone?: string; redirect?: string }>;
};

export default function OtpPage({ searchParams }: TOtpPageProps) {
    return (
        <div className="flex flex-col px-5 pt-8">
            <Suspense fallback={null}>
                <OtpContent searchParams={searchParams} />
            </Suspense>
        </div>
    );
}

async function OtpContent({ searchParams }: TOtpPageProps) {
    const { phone, redirect: rawRedirect } = await searchParams;
    const parsedPhone = phone ? parsePhone(phone) : null;
    const redirectTarget = sanitizeRedirectPath(rawRedirect);

    if (!parsedPhone) {
        redirect(buildAuthHref('/user-check', { redirect: redirectTarget }));
    }

    return (
        <>
            <AuthSectionHeader
                icon="/assets/icons/mail-check.svg"
                title="تایید شماره موبایل"
                subtitle="کد اعتبارسنجی پیامک شده به شماره زیر را وارد کنید"
            />

            <OtpForm phone={parsedPhone} redirectTo={redirectTarget ?? undefined} />
        </>
    );
}
