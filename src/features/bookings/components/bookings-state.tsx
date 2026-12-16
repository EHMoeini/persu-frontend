'use client';

import { ZodError } from 'zod';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/link-button';
import { Spinner } from '@/components/ui/spinner';
import { isHttpError } from '@/utils/http/http-core';

import { getBookingErrorMessage } from '../bookings.logic';

function readErrorCode(error: { code?: string; response?: unknown }): string | undefined {
    if (error.code) return error.code;
    if (error.response && typeof error.response === 'object' && 'code' in error.response) {
        const code = (error.response as { code?: unknown }).code;
        return typeof code === 'string' ? code : undefined;
    }
    return undefined;
}

export function toBookingErrorMessage(error: unknown): string {
    if (isHttpError(error)) {
        return getBookingErrorMessage(readErrorCode(error), error.status);
    }

    if (error instanceof ZodError) {
        return getBookingErrorMessage('validation_error', 400);
    }

    return getBookingErrorMessage();
}

export function BookingsLoadingState() {
    return (
        <Card
            className="flex flex-col items-center justify-center gap-3 px-6 py-10 text-center"
            radiusClassName="rounded-2xl"
        >
            <Spinner className="size-6 text-primary" />
            <p className="text-xs leading-5 text-foreground-muted">در حال دریافت اطلاعات...</p>
        </Card>
    );
}

type TBookingsErrorStateProps = {
    message: string;
    onRetry?: () => void;
    backHref?: string;
};

export function BookingsErrorState({
    message,
    onRetry,
    backHref = '/bookings',
}: TBookingsErrorStateProps) {
    return (
        <Card
            className="flex flex-col items-center gap-3 px-6 py-8 text-center"
            radiusClassName="rounded-2xl"
        >
            <p role="alert" className="text-xs leading-5 font-medium text-error">
                {message}
            </p>
            <div className="flex w-full flex-col gap-2">
                {onRetry ? (
                    <Button type="button" onClick={onRetry}>
                        تلاش مجدد
                    </Button>
                ) : null}
                {backHref ? (
                    <LinkButton href={backHref} prefetch={false} variant="soft">
                        بازگشت به رزروهای من
                    </LinkButton>
                ) : null}
            </div>
        </Card>
    );
}
