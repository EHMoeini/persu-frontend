import { LinkButton } from '@/components/ui/link-button';
import { MaskedIcon } from '@/components/ui/masked-icon';

/** Tinted help banner below the reservation history. */
export function BookingsSupportCard() {
    return (
        <section className="flex items-center gap-3 rounded-2xl bg-surface-muted p-3.5">
            <MaskedIcon
                src="/assets/icons/landing/support-headset.svg"
                className="h-[18px] w-5 shrink-0 text-secondary"
            />

            <div className="min-w-0 flex-1">
                <h2 className="text-xs leading-4 font-bold text-foreground">
                    نیاز به راهنمایی یا لغو سانس دارید؟
                </h2>
                <p className="mt-0.5 text-[11px] leading-4 text-foreground-muted">
                    پشتیبانی ۲۴ ساعته پرسو همیشه همراه شماست
                </p>
            </div>

            <LinkButton
                href="/#contact"
                prefetch={false}
                variant="surface"
                size="card"
                className="shrink-0"
            >
                گفتگو با پشتیبانی
            </LinkButton>
        </section>
    );
}
