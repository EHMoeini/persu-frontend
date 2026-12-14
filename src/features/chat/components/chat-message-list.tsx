'use client';

import Link from 'next/link';
import { Fragment, useEffect, useRef } from 'react';

import { MaskedIcon } from '@/components/ui/masked-icon';
import { Spinner } from '@/components/ui/spinner';

import { parseReplySegments } from '../chat.logic';
import type { IChatErrorState, IChatLinkItem, IChatMessage } from '../chat.models';

const STARTER_PROMPTS = [
    'سالن فوتسال در تهران',
    'استخر سرپوشیده',
    'قوانین کنسلی و بازپرداخت',
] as const;

const CHIP_CLASS_NAME =
    'rounded-full border border-outline-soft bg-surface-card px-3.5 py-1.5 text-xs leading-4 font-medium text-foreground drop-shadow-subtle transition-colors hover:bg-surface-high disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

const LINK_CHIP_CLASS_NAME =
    'inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-soft px-3 py-1.5 text-xs leading-4 font-medium text-primary transition-colors hover:bg-primary-fixed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

const ERROR_ACTION_CLASS_NAME =
    'self-start rounded-lg bg-surface-card px-3 py-1.5 text-xs leading-4 font-bold text-error shadow-input transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

type TChatMessageListProps = {
    messages: IChatMessage[];
    error: IChatErrorState | null;
    isSending: boolean;
    isResetting: boolean;
    isAuthLoading: boolean;
    onSend: (text: string) => void;
    onRetry: () => void;
    onReset: () => void;
};

function AssistantMessageContent({ text }: { text: string }) {
    const lines = parseReplySegments(text);

    return (
        <div className="space-y-1.5 text-sm leading-6">
            {lines.map((segments, lineIndex) => {
                if (segments.length === 0) {
                    return <div key={lineIndex} aria-hidden className="h-1.5" />;
                }

                return (
                    <p key={lineIndex} className="break-words">
                        {segments.map((segment, segIndex) => {
                            if (segment.type === 'bold') {
                                return (
                                    <strong key={segIndex} className="font-bold">
                                        {segment.value}
                                    </strong>
                                );
                            }

                            if (segment.type === 'link' && segment.href) {
                                const linkClassName =
                                    'font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

                                return segment.external ? (
                                    <a
                                        key={segIndex}
                                        href={segment.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={linkClassName}
                                    >
                                        {segment.value}
                                    </a>
                                ) : (
                                    <Link
                                        key={segIndex}
                                        href={segment.href}
                                        className={linkClassName}
                                    >
                                        {segment.value}
                                    </Link>
                                );
                            }

                            return <Fragment key={segIndex}>{segment.value}</Fragment>;
                        })}
                    </p>
                );
            })}
        </div>
    );
}

function ChatLinkChip({ link }: { link: IChatLinkItem }) {
    const content = (
        <>
            <span>{link.label}</span>
            <MaskedIcon src="/assets/icons/arrow-continue.svg" className="size-2.5 text-primary" />
        </>
    );

    if (link.external) {
        return (
            <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CHIP_CLASS_NAME}
            >
                {content}
            </a>
        );
    }

    return (
        <Link href={link.href} className={LINK_CHIP_CLASS_NAME}>
            {content}
        </Link>
    );
}

/** Conversation feed with empty-state starter prompts, rich assistant replies, quick replies, and inline errors. */
export function ChatMessageList({
    messages,
    error,
    isSending,
    isResetting,
    isAuthLoading,
    onSend,
    onRetry,
    onReset,
}: TChatMessageListProps) {
    const bottomRef = useRef<HTMLDivElement>(null);
    const chipsDisabled = isSending || isResetting || isAuthLoading;

    useEffect(() => {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        bottomRef.current?.scrollIntoView({
            behavior: reducedMotion ? 'auto' : 'smooth',
            block: 'end',
        });
    }, [messages.length, isSending, error]);

    return (
        <div className="flex flex-1 flex-col gap-3 px-4 py-4">
            {messages.length === 0 && !isSending ? (
                <section
                    aria-label="معرفی دستیار هوشمند پرسو"
                    className="my-auto flex flex-col items-center gap-4 rounded-2xl border border-outline-soft bg-surface-card p-5 text-center drop-shadow-subtle"
                >
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft">
                        <MaskedIcon
                            src="/assets/icons/landing/support-headset.svg"
                            className="h-[21px] w-[23px] text-primary"
                        />
                    </span>

                    <div className="flex flex-col gap-1.5">
                        <h2 className="text-base leading-6 font-bold text-foreground">
                            سلام! من آرنا هستم
                        </h2>
                        <p className="text-xs leading-5 text-foreground-muted">
                            دستیار هوشمند پرسو برای پیدا کردن سالن‌های ورزشی، بررسی سانس‌های خالی،
                            راهنمایی رزرو و پاسخ به پرسش‌های شما.
                        </p>
                    </div>

                    <div className="flex flex-wrap justify-center gap-2 pt-1">
                        {STARTER_PROMPTS.map((prompt) => (
                            <button
                                key={prompt}
                                type="button"
                                disabled={chipsDisabled}
                                onClick={() => onSend(prompt)}
                                className={CHIP_CLASS_NAME}
                            >
                                {prompt}
                            </button>
                        ))}
                    </div>
                </section>
            ) : (
                <div className="flex flex-col gap-3">
                    {messages.map((msg, index) => {
                        const isUser = msg.role === 'user';
                        const isLatestAssistant = !isUser && index === messages.length - 1;

                        return (
                            <div
                                key={msg.id}
                                className={`flex flex-col gap-2 ${
                                    isUser ? 'items-end' : 'items-start'
                                }`}
                            >
                                <div
                                    className={`max-w-[85%] px-3.5 py-2.5 ${
                                        isUser
                                            ? 'rounded-2xl rounded-ee-sm bg-primary text-on-accent'
                                            : 'rounded-2xl rounded-es-sm border border-outline-soft bg-surface-card text-foreground drop-shadow-subtle'
                                    }`}
                                >
                                    {isUser ? (
                                        <p className="text-sm leading-6 break-words whitespace-pre-wrap">
                                            {msg.text}
                                        </p>
                                    ) : (
                                        <AssistantMessageContent text={msg.text} />
                                    )}
                                </div>

                                {!isUser && msg.links && msg.links.length > 0 ? (
                                    <div className="flex max-w-[85%] flex-wrap gap-1.5">
                                        {msg.links.map((link, linkIndex) => (
                                            <ChatLinkChip
                                                key={`${linkIndex}-${link.href}-${link.label}`}
                                                link={link}
                                            />
                                        ))}
                                    </div>
                                ) : null}

                                {isLatestAssistant &&
                                msg.quickReplies &&
                                msg.quickReplies.length > 0 ? (
                                    <div className="flex max-w-[92%] flex-wrap gap-1.5 pt-0.5">
                                        {msg.quickReplies.map((chip, chipIndex) => (
                                            <button
                                                key={`${chipIndex}-${chip}`}
                                                type="button"
                                                disabled={chipsDisabled}
                                                onClick={() => onSend(chip)}
                                                className={CHIP_CLASS_NAME}
                                            >
                                                {chip}
                                            </button>
                                        ))}
                                    </div>
                                ) : null}
                            </div>
                        );
                    })}
                </div>
            )}

            {isSending ? (
                <div
                    aria-live="polite"
                    className="flex items-center gap-2 self-start rounded-2xl rounded-es-sm border border-outline-soft bg-surface-card px-3.5 py-2.5 text-xs leading-5 text-foreground-muted drop-shadow-subtle"
                >
                    <Spinner className="size-3.5 text-primary" />
                    <span>آرنا در حال پاسخ‌گویی است...</span>
                </div>
            ) : null}

            {error ? (
                <div
                    role="alert"
                    className="flex flex-col gap-2.5 rounded-xl bg-error-tint p-3 text-error"
                >
                    <p className="text-xs leading-5 font-medium">{error.message}</p>

                    {error.action === 'retry' ? (
                        <button
                            type="button"
                            disabled={isSending || isResetting}
                            onClick={onRetry}
                            className={ERROR_ACTION_CLASS_NAME}
                        >
                            تلاش مجدد
                        </button>
                    ) : error.action === 'reauth' ? (
                        <Link href="/user-check?redirect=/chat" className={ERROR_ACTION_CLASS_NAME}>
                            ورود مجدد
                        </Link>
                    ) : error.action === 'reset_session' ? (
                        <button
                            type="button"
                            disabled={isResetting}
                            onClick={onReset}
                            className={ERROR_ACTION_CLASS_NAME}
                        >
                            شروع گفت‌وگوی جدید
                        </button>
                    ) : null}
                </div>
            ) : null}

            <div ref={bottomRef} />
        </div>
    );
}
