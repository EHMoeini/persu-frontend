'use client';

import { useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';

import { MaskedIcon } from '@/components/ui/masked-icon';
import { Spinner } from '@/components/ui/spinner';
import { toPersianDigits } from '@/utils/shared.util';

import { MAX_CHAT_MESSAGE_LENGTH } from '../chat.logic';

const CHAR_HINT_THRESHOLD = 1200;
const MAX_TEXTAREA_HEIGHT_PX = 112;

type TChatComposerProps = {
    isSending: boolean;
    isAuthLoading: boolean;
    onSend: (text: string) => void;
};

/** Sticky bottom message composer with safe-area padding, Enter-to-send, and Persian char counter. */
export function ChatComposer({ isSending, isAuthLoading, onSend }: TChatComposerProps) {
    const [text, setText] = useState('');
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const trimmed = text.trim();
    const isBlocked = isSending || isAuthLoading;
    const canSubmit = !isBlocked && trimmed.length > 0;
    const showCharHint = text.length >= CHAR_HINT_THRESHOLD;

    const resetTextareaHeight = () => {
        const el = textareaRef.current;
        if (el) {
            el.style.height = 'auto';
        }
    };

    const submit = () => {
        if (!canSubmit) return;
        onSend(trimmed);
        setText('');
        resetTextareaHeight();
    };

    const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        submit();
    };

    const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
        setText(event.target.value);
        const el = event.target;
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT_PX)}px`;
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            submit();
        }
    };

    return (
        <div className="sticky bottom-0 z-20 w-full max-w-97.5 border-t border-outline-soft bg-surface-card/95 px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] backdrop-blur">
            <form onSubmit={handleFormSubmit} className="flex items-end gap-2">
                <textarea
                    ref={textareaRef}
                    value={text}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    rows={1}
                    maxLength={MAX_CHAT_MESSAGE_LENGTH}
                    disabled={isAuthLoading}
                    aria-label="پیام به آرنا"
                    placeholder="پیام خود را بنویسید..."
                    className="max-h-28 min-h-11 flex-1 resize-none rounded-xl bg-surface-muted px-3.5 py-2.5 text-sm leading-6 text-foreground placeholder:text-placeholder focus:ring-2 focus:ring-focus focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                />

                <button
                    type="submit"
                    disabled={!canSubmit}
                    aria-label="ارسال پیام"
                    className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-on-accent shadow-action transition-colors hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                >
                    {isSending ? (
                        <Spinner className="size-4" />
                    ) : (
                        <MaskedIcon src="/assets/icons/landing/send.svg" className="size-[15px]" />
                    )}
                </button>
            </form>

            {showCharHint ? (
                <p
                    className={`mt-1.5 text-end text-[11px] leading-4 font-medium ${
                        text.length >= MAX_CHAT_MESSAGE_LENGTH
                            ? 'text-error'
                            : 'text-foreground-muted'
                    }`}
                >
                    {toPersianDigits(String(text.length))} /{' '}
                    {toPersianDigits(String(MAX_CHAT_MESSAGE_LENGTH))}
                </p>
            ) : null}
        </div>
    );
}
