'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DesignIcon } from '@/components/ui/design-icon';
import { snackbarEvents } from '@/utils/snackbar-events.util';

import { formatToman } from '../profile.logic';
import type { IWalletSummary } from '../profile.models';

/** Wallet balance preview with an upcoming top-up action. */
export function ProfileWalletCard({ wallet }: { wallet: IWalletSummary }) {
    return (
        <Card className="p-4">
            <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col items-start">
                    <div className="flex items-center gap-1.5">
                        <span className="text-xs leading-4 text-foreground-muted">
                            موجودی کیف پول
                        </span>
                        <DesignIcon
                            src="/assets/icons/profile/wallet.svg"
                            className="h-3 w-[12.667px]"
                        />
                        <span className="shrink-0 rounded-full bg-surface-high px-2 py-0.5 text-[10px] leading-[15px] font-medium text-foreground-muted">
                            به زودی
                        </span>
                    </div>

                    <p className="mt-1 flex items-baseline gap-1.5">
                        <span className="text-xl leading-7 font-extrabold text-foreground">
                            {formatToman(wallet.balance)}
                        </span>
                        <span className="text-xs leading-4 font-medium text-foreground-muted">
                            تومان
                        </span>
                    </p>
                </div>

                <Button
                    type="button"
                    variant="soft"
                    size="sm"
                    onClick={() => snackbarEvents.emit('به زودی در دسترس خواهد بود', 'info')}
                    icon={
                        <DesignIcon
                            src="/assets/icons/profile/plus.svg"
                            className="size-[9.333px]"
                        />
                    }
                >
                    افزایش موجودی
                </Button>
            </div>
        </Card>
    );
}
