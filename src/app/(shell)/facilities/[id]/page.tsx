import type { Metadata } from 'next';
import { Suspense } from 'react';

import {
    FacilityLoadingState,
    FacilityScreen,
} from '@/features/facility/components/facility-screen';

export const metadata: Metadata = {
    title: 'جزئیات مجموعه ورزشی | پرسو',
    description: 'جزئیات مجموعه، امکانات، موقعیت مکانی و سانس‌های آزاد برای رزرو.',
};

async function FacilityRouteContent({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <FacilityScreen key={id} facilityId={id} />;
}

export default function FacilityPage({ params }: { params: Promise<{ id: string }> }) {
    return (
        <Suspense fallback={<FacilityLoadingState />}>
            <FacilityRouteContent params={params} />
        </Suspense>
    );
}
