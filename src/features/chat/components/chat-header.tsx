'use client';

import { BackButton } from '@/components/shared/back-button';
import { Button } from '@/components/ui/button';
import { MaskedIcon } from '@/components/ui/masked-icon';

type TChatHeaderProps = {
    onReset: () => void;
    onOpenHistory: () => void;
    isSending: boolean;
    isAuthLoading: boolean;
};

/** Sticky top bar for the Arena assistant screen (no shell chrome). */
export function ChatHeader({ onReset, onOpenHistory, isSending, isAuthLoading }: TChatHeaderProps) {
    const actionsDisabled = isSending || isAuthLoading;

    return (
        <header className="sticky top-0 right-0 z-20 flex w-full items-center gap-3 bg-surface-card px-4 pt-3 pb-4 drop-shadow-subtle">
            <BackButton />

            <div className="flex min-w-0 flex-1 flex-col">
                <h1 className="text-base leading-5 font-bold text-foreground">آرنا</h1>
                <p className="truncate text-xs leading-4.25 text-outline">دستیار هوشمند پرسو</p>
            </div>

            <Button
                variant="soft"
                size="sm"
                onClick={onOpenHistory}
                disabled={actionsDisabled}
                icon={<MaskedIcon src="/assets/icons/clock.svg" className="size-3.5" />}
                className="shrink-0"
            >
                تاریخچه
            </Button>

            <Button
                variant="soft"
                size="sm"
                onClick={onReset}
                disabled={actionsDisabled}
                icon={<MaskedIcon src="/assets/icons/bookings/refresh.svg" className="size-3.5" />}
                className="shrink-0"
            >
                گفت‌وگوی جدید
            </Button>
        </header>
    );
}
