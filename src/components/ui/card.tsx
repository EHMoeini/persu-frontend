import type { ReactNode } from 'react';

type TCardProps = {
    id?: string;
    children: ReactNode;
    className?: string;
    /** Corner radius utility — defaults to the auth card's 12px radius. */
    radiusClassName?: string;
};

/** White elevated container — Figma "Interactive Form Card". */
export function Card({
    id,
    children,
    className = 'p-5',
    radiusClassName = 'rounded-xl',
}: TCardProps) {
    return (
        <div
            id={id}
            className={`${radiusClassName} bg-surface-card drop-shadow-subtle ${className}`}
        >
            {children}
        </div>
    );
}
