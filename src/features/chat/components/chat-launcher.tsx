'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { MaskedIcon } from '@/components/ui/masked-icon';
import { useBottomNavStore } from '@/stores/bottom-nav.store';

/**
 * Floating assistant launcher inside shell pages. Docks smoothly when BottomNav
 * hides on scroll and stays hidden on `/facilities/` routes so it never overlaps
 * `FacilityBookingBar`.
 */
export function ChatLauncher() {
    const pathname = usePathname();
    const docked = useBottomNavStore((state) => state.hidden);

    if (pathname.startsWith('/facilities/')) return null;

    return (
        <div
            className={`pointer-events-none fixed inset-x-0 z-20 transition-[bottom] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                docked
                    ? 'bottom-[calc(env(safe-area-inset-bottom)+1rem)]'
                    : 'bottom-[calc(env(safe-area-inset-bottom)+6.25rem)]'
            }`}
        >
            <div className="mx-auto flex w-full max-w-97.5 justify-end px-4">
                <Link
                    href="/chat"
                    aria-label="گفت‌وگو با دستیار هوشمند پرسو"
                    className="pointer-events-auto flex size-12 items-center justify-center rounded-full bg-primary text-on-accent shadow-floating transition-colors hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                    <MaskedIcon
                        src="/assets/icons/landing/support-headset.svg"
                        className="h-[18px] w-5"
                    />
                </Link>
            </div>
        </div>
    );
}
