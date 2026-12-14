import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ChatScreen } from '@/features/chat/components/chat-screen';

export const metadata: Metadata = {
    title: 'دستیار هوشمند پرسو | آرنا',
    description:
        'گفت‌وگو با آرنا، دستیار هوشمند پرسو برای جستجوی سالن‌ها، سانس‌ها و راهنمایی رزرو.',
};

export default function ChatPage() {
    return (
        <Suspense fallback={null}>
            <ChatScreen />
        </Suspense>
    );
}
