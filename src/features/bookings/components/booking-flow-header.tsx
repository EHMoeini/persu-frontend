import { BackButton } from '@/components/shared/back-button';

/** Sticky app bar for the rebook and payment flow (no shell chrome). */
export function BookingFlowHeader({ title }: { title: string }) {
    return (
        <header className="sticky top-0 right-0 z-20 flex w-full items-center gap-3 bg-surface-card px-4 pt-3 pb-4 drop-shadow-subtle">
            <BackButton />
            <h1 className="text-base leading-6 font-bold text-foreground">{title}</h1>
        </header>
    );
}
