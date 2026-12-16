'use client';

import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { toPersianDigits } from '@/utils/shared.util';

import { useChatSessions } from '../chat.query';
import type { IChatSessionSummary } from '../chat.models';

type TChatHistorySheetProps = {
    open: boolean;
    onClose: () => void;
    activeSessionId: string;
    deletingSessionId: string | null;
    isBusy: boolean;
    onSelectSession: (sessionId: string) => void;
    onDeleteSession: (sessionId: string) => void;
};

function SessionRow({
    session,
    isActive,
    isDeleting,
    isBusy,
    onSelect,
    onDelete,
}: {
    session: IChatSessionSummary;
    isActive: boolean;
    isDeleting: boolean;
    isBusy: boolean;
    onSelect: () => void;
    onDelete: () => void;
}) {
    return (
        <div
            className={`flex items-center gap-2 rounded-xl border p-3 ${
                isActive ? 'border-primary bg-primary-soft' : 'border-outline-soft bg-surface-card'
            }`}
        >
            <button
                type="button"
                onClick={onSelect}
                disabled={isBusy || isDeleting}
                className="flex min-w-0 flex-1 flex-col gap-1 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60"
            >
                <span className="truncate text-sm leading-5 font-bold text-foreground">
                    {session.title.trim() || 'گفت‌وگو'}
                </span>
                <span className="line-clamp-2 text-xs leading-5 text-foreground-muted">
                    {session.preview.trim() || 'بدون پیام'}
                </span>
                <span className="text-[11px] leading-4 text-outline">
                    {toPersianDigits(String(session.message_count))} پیام
                </span>
            </button>

            <button
                type="button"
                onClick={onDelete}
                disabled={isBusy || isDeleting}
                aria-label={`حذف ${session.title.trim() || 'گفت‌وگو'}`}
                className="flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs leading-4 font-medium text-error transition-colors hover:bg-error-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-40"
            >
                {isDeleting ? <Spinner className="size-3" /> : null}
                <span>حذف</span>
            </button>
        </div>
    );
}

/** Saved-conversation drawer opened from the Arena chat header. */
export function ChatHistorySheet({
    open,
    onClose,
    activeSessionId,
    deletingSessionId,
    isBusy,
    onSelectSession,
    onDeleteSession,
}: TChatHistorySheetProps) {
    const { data, isPending, isError, refetch } = useChatSessions(open);
    const sessions = data?.sessions ?? [];

    return (
        <BottomSheet open={open} onClose={onClose} title="تاریخچه گفت‌وگوها">
            {isPending ? (
                <div className="flex items-center justify-center py-8">
                    <Spinner className="size-5 text-primary" />
                </div>
            ) : isError ? (
                <div className="flex flex-col items-center gap-3 py-6 text-center">
                    <p className="text-xs leading-5 text-foreground-muted">
                        دریافت تاریخچه گفت‌وگوها ممکن نشد.
                    </p>
                    <Button variant="soft" onClick={() => void refetch()}>
                        تلاش دوباره
                    </Button>
                </div>
            ) : sessions.length === 0 ? (
                <p className="py-8 text-center text-xs leading-5 text-foreground-muted">
                    هنوز گفت‌وگوی ذخیره‌شده‌ای ندارید.
                </p>
            ) : (
                <div className="flex flex-col gap-2">
                    {sessions.map((session) => (
                        <SessionRow
                            key={session.session_id}
                            session={session}
                            isActive={session.session_id === activeSessionId}
                            isDeleting={deletingSessionId === session.session_id}
                            isBusy={isBusy}
                            onSelect={() => {
                                onSelectSession(session.session_id);
                                onClose();
                            }}
                            onDelete={() => onDeleteSession(session.session_id)}
                        />
                    ))}
                </div>
            )}
        </BottomSheet>
    );
}
