'use client';

import { useEffect, useState } from 'react';

import { snackbarEvents } from '@/utils/snackbar-events.util';

type TSnackbarVariant = 'error' | 'warning' | 'info' | 'success' | 'default';

type TActiveSnackbar = {
    id: number;
    message: string;
    variant: TSnackbarVariant;
};

const AUTO_DISMISS_MS = 4000;

const VARIANT_DOT_CLASS: Record<TSnackbarVariant, string> = {
    error: 'bg-danger',
    warning: 'bg-warning',
    info: 'bg-primary-inverse',
    success: 'bg-success',
    default: 'bg-primary-inverse',
};

/** Global toast/snackbar host subscribing to `snackbarEvents`. */
export function SnackbarHost() {
    const [active, setActive] = useState<TActiveSnackbar | null>(null);

    useEffect(() => {
        let nextId = 0;

        return snackbarEvents.subscribe(({ message, variant = 'default' }) => {
            nextId += 1;
            setActive({ id: nextId, message, variant });
        });
    }, []);

    useEffect(() => {
        if (!active) return;

        const timer = window.setTimeout(() => {
            setActive(null);
        }, AUTO_DISMISS_MS);

        return () => window.clearTimeout(timer);
    }, [active]);

    if (!active) return null;

    const isUrgent = active.variant === 'error';

    return (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 mx-auto w-full max-w-97.5 px-4 pb-[env(safe-area-inset-bottom)]">
            <div
                role={isUrgent ? 'alert' : 'status'}
                aria-live={isUrgent ? 'assertive' : 'polite'}
                aria-atomic="true"
                className="pointer-events-auto flex items-center justify-between gap-3 rounded-xl bg-surface-inverse px-4 py-3 text-sm leading-6 text-foreground-inverse shadow-floating"
            >
                <div className="flex min-w-0 items-center gap-2.5">
                    <span
                        aria-hidden="true"
                        className={`size-2 shrink-0 rounded-full ${VARIANT_DOT_CLASS[active.variant]}`}
                    />
                    <span className="break-words">{active.message}</span>
                </div>

                <button
                    type="button"
                    onClick={() => setActive(null)}
                    aria-label="بستن اعلان"
                    className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-primary-inverse transition-colors hover:bg-surface-card/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                    بستن
                </button>
            </div>
        </div>
    );
}
