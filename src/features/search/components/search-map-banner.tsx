'use client';

import {
    BUTTON_BASE_CLASS_NAME,
    BUTTON_VARIANT_SIZE_CLASS_NAMES,
} from '@/components/ui/button-styles';
import { DesignIcon } from '@/components/ui/design-icon';
import { snackbarEvents } from '@/utils/snackbar-events.util';

/** Interstitial banner for the upcoming map discovery view (non-404 coming-soon state). */
export function SearchMapBanner() {
    return (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-linear-to-l from-primary-fixed to-surface-high p-3.5">
            <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary drop-shadow-subtle">
                    <DesignIcon src="/assets/icons/search/map.svg" className="size-[16.5px]" />
                </span>

                <div className="flex min-w-0 flex-col items-start">
                    <p className="text-xs leading-4 font-bold text-foreground">
                        جستجوی زنده روی نقشه تهران
                    </p>
                    <p className="mt-1 text-[11px] leading-[16.5px] font-medium text-foreground-muted">
                        مشاهده سالن‌های نزدیک با قابلیت تفکیک سانس
                    </p>
                </div>
            </div>

            <button
                type="button"
                onClick={() =>
                    snackbarEvents.emit('جستجوی زنده روی نقشه به‌زودی فعال می‌شود.', 'info')
                }
                className={`${BUTTON_BASE_CLASS_NAME} ${BUTTON_VARIANT_SIZE_CLASS_NAMES.surface.card} shrink-0`}
            >
                به زودی
            </button>
        </div>
    );
}
