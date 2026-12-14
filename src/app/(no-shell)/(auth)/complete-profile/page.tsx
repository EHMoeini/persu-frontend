import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AuthSectionHeader } from '@/components/auth/auth-section-header';
import { buildAuthHref, sanitizeRedirectPath } from '@/features/auth/auth.logic';
import { CompleteProfileForm } from '@/features/profile/components/complete-profile-form';

export const metadata: Metadata = {
    title: 'تکمیل اطلاعات کاربری | پرسو',
};

type TCompleteProfilePageProps = {
    searchParams: Promise<{ redirect?: string }>;
};

export default function CompleteProfilePage({ searchParams }: TCompleteProfilePageProps) {
    return (
        <div className="flex flex-col px-5 pt-8">
            <AuthSectionHeader
                icon="/assets/icons/id-card.svg"
                title="تکمیل اطلاعات کاربری"
                subtitle="برای ادامه و ثبت رزرو، نام و نام خانوادگی خود را وارد نمایید."
            />

            <Suspense fallback={null}>
                <CompleteProfileContent searchParams={searchParams} />
            </Suspense>
        </div>
    );
}

async function CompleteProfileContent({ searchParams }: TCompleteProfilePageProps) {
    const { redirect: rawRedirect } = await searchParams;
    const redirectTarget = sanitizeRedirectPath(rawRedirect);
    const userCheckHref = buildAuthHref('/user-check', { redirect: redirectTarget });

    return <CompleteProfileForm redirectTo={redirectTarget ?? '/'} userCheckHref={userCheckHref} />;
}
