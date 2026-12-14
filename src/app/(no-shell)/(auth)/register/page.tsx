import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { AuthSectionHeader } from '@/components/auth/auth-section-header';
import { buildAuthHref, sanitizeRedirectPath } from '@/features/auth/auth.logic';
import { parsePhone } from '@/features/auth/auth.phone';
import { RegisterForm } from '@/features/auth/components/register-form';

export const metadata: Metadata = {
    title: 'ایجاد حساب کاربری | پرسو',
};

type TRegisterPageProps = {
    searchParams: Promise<{ phone?: string; redirect?: string }>;
};

export default function RegisterPage({ searchParams }: TRegisterPageProps) {
    return (
        <div className="flex flex-col px-5 pt-8">
            <Suspense fallback={null}>
                <RegisterContent searchParams={searchParams} />
            </Suspense>
        </div>
    );
}

async function RegisterContent({ searchParams }: TRegisterPageProps) {
    const { phone, redirect: rawRedirect } = await searchParams;
    const parsedPhone = phone ? parsePhone(phone) : null;
    const redirectTarget = sanitizeRedirectPath(rawRedirect);

    if (!parsedPhone) {
        redirect(buildAuthHref('/user-check', { redirect: redirectTarget }));
    }

    return (
        <>
            <AuthSectionHeader
                icon="/assets/icons/user-plus.svg"
                title="ایجاد حساب کاربری"
                subtitle="برای رزرو آسان زمین‌ها و سالن‌های ورزشی ثبت‌نام کنید."
            />

            <RegisterForm phone={parsedPhone} redirectTo={redirectTarget ?? undefined} />
        </>
    );
}
