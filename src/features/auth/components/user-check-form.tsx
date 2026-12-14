'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { StaticImage } from '@/components/ui/static-image';
import { isHttpError } from '@/utils/http/http-core';

import { useUserCheck } from '../auth.hook';
import { buildAuthHref, mapAuthError } from '../auth.logic';
import { parsePhone, type NationalPhone } from '../auth.phone';

import { PhoneField } from './phone-field';

const HINT_TEXT = 'کد تایید یکبار مصرف به این شماره پیامک خواهد شد.';

/** The user-check card — phone entry that routes to login or register. */
export function UserCheckForm({
    initialPhone,
    redirectTo,
}: {
    initialPhone?: NationalPhone;
    redirectTo?: string;
}) {
    const router = useRouter();
    const [phone, setPhone] = useState(initialPhone ?? '');
    const userCheck = useUserCheck();
    const isValid = parsePhone(phone) !== null;
    const error = userCheck.error
        ? mapAuthError(isHttpError(userCheck.error) ? userCheck.error.code : undefined)
        : null;

    const handleSubmit = async () => {
        const parsed = parsePhone(phone);
        if (!parsed || userCheck.isPending) return;

        try {
            const { exists } = await userCheck.mutateAsync(parsed);
            router.push(
                buildAuthHref(exists ? '/login' : '/register', {
                    phone: parsed,
                    redirect: redirectTo,
                }),
            );
        } catch {
            // The failure state is rendered from `userCheck.error` below.
        }
    };

    return (
        <Card>
            <div className="flex flex-col gap-5">
                <PhoneField
                    value={phone}
                    onValueChange={setPhone}
                    hint={HINT_TEXT}
                    error={error}
                    disabled={userCheck.isPending}
                />
                <Button
                    onClick={handleSubmit}
                    disabled={!isValid}
                    loading={userCheck.isPending}
                    icon={
                        <span className="relative block h-2.25 w-3 rotate-180">
                            <StaticImage
                                src="/assets/icons/arrow-button.svg"
                                className="absolute inset-0 block size-full max-w-none"
                            />
                        </span>
                    }
                >
                    ادامه
                </Button>
            </div>
        </Card>
    );
}
