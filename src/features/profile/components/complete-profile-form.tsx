'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { StaticImage } from '@/components/ui/static-image';
import { TextField } from '@/components/ui/text-field';
import { useAuthStore } from '@/stores/auth.store';
import { isHttpError } from '@/utils/http/http-core';

import { useUpdateProfile } from '../profile.hook';
import { mapProfileError } from '../profile.logic';
import { useProfile } from '../profile.query';

const NAME_MAX_LENGTH = 64;

type TCompleteProfileFormProps = {
    /** Already-sanitized relative destination after completing user info. */
    redirectTo: string;
    /** Auth fallback preserving the pending redirect if the user is signed out. */
    userCheckHref: string;
};

/** Captures or confirms the user's display name (`nickName`) before continuing. */
export function CompleteProfileForm({ redirectTo, userCheckHref }: TCompleteProfileFormProps) {
    const router = useRouter();
    const status = useAuthStore((state) => state.status);
    const { data, isLoading } = useProfile();
    const { mutate: saveProfile, isPending, error: mutationError } = useUpdateProfile();
    const [draftName, setDraftName] = useState<string | null>(null);

    useEffect(() => {
        if (status === 'unauthenticated') {
            router.replace(userCheckHref);
        }
    }, [status, router, userCheckHref]);

    if (status !== 'authenticated' || (isLoading && !data)) {
        return (
            <Card className="flex items-center justify-center p-8">
                <Spinner className="size-6 text-primary" />
            </Card>
        );
    }

    const savedName = data?.user.nickName?.trim() ?? '';
    const name = draftName ?? savedName;
    const trimmedName = name.trim();
    const canSubmit = trimmedName.length > 0 && trimmedName.length <= NAME_MAX_LENGTH;
    const error = mutationError
        ? mapProfileError(isHttpError(mutationError) ? mutationError.code : undefined)
        : null;

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!canSubmit || isPending) return;

        if (trimmedName === savedName) {
            router.replace(redirectTo);
            return;
        }

        saveProfile(
            { nickName: trimmedName },
            {
                onSuccess: () => router.replace(redirectTo),
            },
        );
    };

    return (
        <Card className="p-4">
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                <TextField
                    label="نام و نام خانوادگی"
                    icon="/assets/icons/id-card.svg"
                    required
                    autoComplete="name"
                    autoFocus
                    maxLength={NAME_MAX_LENGTH}
                    placeholder="مثال: علیرضا شمس"
                    value={name}
                    onValueChange={setDraftName}
                    error={error}
                    disabled={isPending}
                />

                <div className="pt-1">
                    <Button
                        type="submit"
                        disabled={!canSubmit}
                        loading={isPending}
                        icon={
                            <span className="relative block size-3">
                                <StaticImage
                                    src="/assets/icons/arrow-continue.svg"
                                    className="absolute inset-0 block size-full max-w-none"
                                />
                            </span>
                        }
                    >
                        تایید و ادامه
                    </Button>
                </div>
            </form>
        </Card>
    );
}
