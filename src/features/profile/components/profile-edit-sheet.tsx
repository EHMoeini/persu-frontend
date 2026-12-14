'use client';

import { useState, type FormEvent } from 'react';

import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { isHttpError } from '@/utils/http/http-core';

import { useUpdateProfile } from '../profile.hook';
import { formatPhone, mapProfileError } from '../profile.logic';
import type { IProfile, IProfileUpdate } from '../profile.models';
import { profileUpdateInputSchema } from '../profile.schema';

import { ProfileAvatar } from './profile-avatar';

type TProfileEditSheetProps = {
    profile: IProfile;
    open: boolean;
    onClose: () => void;
};

type TProfileEditFormProps = {
    profile: IProfile;
    isPending: boolean;
    apiError: string | null;
    onResetError: () => void;
    onSave: (input: IProfileUpdate) => void;
};

const NAME_MAX_LENGTH = 64;
const AVATAR_MAX_LENGTH = 500;

/** Bottom sheet for editing the display name and avatar URL. */
export function ProfileEditSheet({ profile, open, onClose }: TProfileEditSheetProps) {
    const { mutate: saveProfile, isPending, error: mutationError, reset } = useUpdateProfile();
    const apiError = mutationError
        ? mapProfileError(isHttpError(mutationError) ? mutationError.code : undefined)
        : null;

    const handleClose = () => {
        reset();
        onClose();
    };

    return (
        <BottomSheet
            open={open}
            onClose={handleClose}
            title="ویرایش حساب کاربری"
            closeLabel="انصراف"
            dismissible={!isPending}
        >
            <ProfileEditForm
                profile={profile}
                isPending={isPending}
                apiError={apiError}
                onResetError={reset}
                onSave={(input) => saveProfile(input, { onSuccess: handleClose })}
            />
        </BottomSheet>
    );
}

/**
 * The form lives inside the dialog children so Headless UI unmounts it when
 * the sheet closes. That resets the draft without remounting the Dialog
 * itself, which is what allows the opening transition to run.
 */
function ProfileEditForm({
    profile,
    isPending,
    apiError,
    onResetError,
    onSave,
}: TProfileEditFormProps) {
    const savedName = profile.nickName?.trim() ?? '';
    const savedAvatar = profile.avatar?.trim() ?? '';
    const [name, setName] = useState(savedName);
    const [avatar, setAvatar] = useState(savedAvatar);
    const [nameError, setNameError] = useState<string | null>(null);
    const [avatarError, setAvatarError] = useState<string | null>(null);

    const trimmedName = name.trim();
    const trimmedAvatar = avatar.trim();
    const nameChanged = trimmedName !== savedName;
    const avatarChanged = trimmedAvatar !== savedAvatar;
    const isDirty = nameChanged || avatarChanged;

    const previewAvatar =
        trimmedAvatar === ''
            ? undefined
            : profileUpdateInputSchema.safeParse({ avatar: trimmedAvatar }).success
              ? trimmedAvatar
              : profile.avatar;

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!isDirty || isPending) return;

        const payload: IProfileUpdate = {};
        if (nameChanged) payload.nickName = trimmedName;
        if (avatarChanged) payload.avatar = trimmedAvatar;

        const parsed = profileUpdateInputSchema.safeParse(payload);
        if (!parsed.success) {
            const hasAvatarIssue = parsed.error.issues.some((issue) => issue.path[0] === 'avatar');
            const hasNameIssue = parsed.error.issues.some((issue) => issue.path[0] === 'nickName');
            setAvatarError(
                hasAvatarIssue
                    ? 'نشانی تصویر باید لینک معتبر (http یا https) و حداکثر ۵۰۰ کاراکتر باشد.'
                    : null,
            );
            setNameError(hasNameIssue ? 'نام نمایشی نمی‌تواند بیشتر از ۶۴ کاراکتر باشد.' : null);
            return;
        }

        onSave(parsed.data);
    };

    return (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div className="flex items-center gap-3 rounded-xl bg-surface-muted p-3">
                <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-surface-high">
                    <ProfileAvatar src={previewAvatar} className="block size-full object-cover" />
                </span>
                <div className="flex min-w-0 flex-col items-start">
                    <span className="text-[11px] leading-[16.5px] text-foreground-muted">
                        شماره همراه
                    </span>
                    <span
                        dir="ltr"
                        className="max-w-full truncate text-sm leading-5 font-bold text-foreground"
                    >
                        {formatPhone(profile.phone)}
                    </span>
                </div>
            </div>

            <TextField
                label="نام نمایشی (اختیاری)"
                icon="/assets/icons/id-card.svg"
                placeholder="مثال: علیرضا شمس"
                helper="اگر خالی بماند، شماره همراه نمایش داده می‌شود."
                maxLength={NAME_MAX_LENGTH}
                autoComplete="nickname"
                autoFocus
                value={name}
                onValueChange={(value) => {
                    setName(value);
                    setNameError(null);
                    onResetError();
                }}
                error={nameError}
                disabled={isPending}
            />

            <div className="flex flex-col gap-1.5">
                <TextField
                    label="نشانی تصویر پروفایل (اختیاری)"
                    type="url"
                    dir="ltr"
                    placeholder="https://example.com/avatar.png"
                    helper="برای حذف تصویر پروفایل، فیلد را خالی بگذارید."
                    maxLength={AVATAR_MAX_LENGTH}
                    value={avatar}
                    onValueChange={(value) => {
                        setAvatar(value);
                        setAvatarError(null);
                        onResetError();
                    }}
                    error={avatarError}
                    disabled={isPending}
                />

                {trimmedAvatar ? (
                    <div className="flex justify-end">
                        <button
                            type="button"
                            onClick={() => {
                                setAvatar('');
                                setAvatarError(null);
                                onResetError();
                            }}
                            disabled={isPending}
                            className="rounded-lg px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            حذف تصویر پروفایل
                        </button>
                    </div>
                ) : null}
            </div>

            {apiError ? (
                <p role="alert" className="text-xs leading-4 text-error">
                    {apiError}
                </p>
            ) : null}

            <Button type="submit" loading={isPending} disabled={!isDirty}>
                ذخیره تغییرات
            </Button>
        </form>
    );
}
