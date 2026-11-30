'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/link-button';
import { MaskedIcon } from '@/components/ui/masked-icon';

import { formatToman } from '../bookings.logic';
import type { IReservation } from '../bookings.models';

/** Mock payment step: a single button flips the page into a success state. */
export function PaymentScreen({ reservation }: { reservation: IReservation }) {
    const [paid, setPaid] = useState(false);

    if (paid) {
        return (
            <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
                <Card
                    className="flex flex-col items-center gap-3 px-6 py-8 text-center"
                    radiusClassName="rounded-2xl"
                >
                    <span className="flex size-14 items-center justify-center rounded-full bg-success/15">
                        <MaskedIcon
                            src="/assets/icons/bookings/check.svg"
                            className="size-6 text-success"
                        />
                    </span>

                    <h2 className="text-base leading-6 font-bold text-foreground">
                        پرداخت با موفقیت انجام شد
                    </h2>
                    <p className="text-xs leading-5 text-foreground-muted">
                        رزرو مجدد شما ثبت شد. این پرداخت آزمایشی است و تراکنش واقعی انجام نشده است.
                    </p>

                    <LinkButton href="/bookings" prefetch={false} className="mt-1">
                        بازگشت به رزروهای من
                    </LinkButton>
                </Card>
            </main>
        );
    }

    return (
        <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-8">
            <Card className="flex flex-col gap-3 p-4" radiusClassName="rounded-2xl">
                <div className="flex items-center justify-between gap-3">
                    <h2 className="text-sm leading-5 font-bold text-foreground">
                        مبلغ قابل پرداخت
                    </h2>
                    <span className="rounded-full bg-surface-high px-3 py-1 text-[11px] leading-4 font-bold text-primary">
                        درگاه آزمایشی
                    </span>
                </div>

                <p className="flex items-baseline gap-1.5">
                    <span className="text-xl leading-7 font-extrabold text-foreground">
                        {formatToman(reservation.price)}
                    </span>
                    <span className="text-xs leading-4 font-medium text-foreground-muted">
                        تومان
                    </span>
                </p>

                <p className="rounded-xl bg-surface-muted p-3 text-xs leading-5 text-foreground-muted">
                    این صفحه شبیه‌سازی درگاه پرداخت است. با زدن دکمه زیر هیچ مبلغی از حساب شما کسر
                    نمی‌شود.
                </p>
            </Card>

            <div className="mt-auto">
                <Button type="button" onClick={() => setPaid(true)}>
                    پرداخت {formatToman(reservation.price)} تومان
                </Button>
            </div>
        </main>
    );
}
