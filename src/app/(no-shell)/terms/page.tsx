import type { Metadata } from 'next';

import { BackButton } from '@/components/shared/back-button';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = {
    title: 'قوانین و مقررات | پرسو',
    description: 'قوانین و شرایط استفاده از پلتفرم ورزشی پرسو.',
};

export default function TermsPage() {
    return (
        <main className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-8">
            <div className="flex items-center gap-2">
                <BackButton
                    tone="high"
                    radiusClassName="rounded-xl"
                    iconClassName="size-[13.333px]"
                />
                <h1 className="text-lg leading-7 font-bold text-foreground">قوانین و مقررات</h1>
            </div>
            <Card className="p-4" radiusClassName="rounded-2xl">
                <p className="text-xs leading-6 text-foreground-muted">
                    متن کامل قوانین و شرایط استفاده به زودی در این صفحه منتشر می‌شود.
                </p>
            </Card>
        </main>
    );
}
