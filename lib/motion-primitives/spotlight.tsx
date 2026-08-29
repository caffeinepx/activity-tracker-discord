/**
 * Spotlight — pointer-follow radial highlight (border-shell friendly).
 * Vanilla adaptation of motion-primitives Spotlight.
 * @see https://motion-primitives.com/docs/spotlight
 */
import { React, useEffect, useRef } from "@webpack/common";

import { cn, prefersReducedMotion } from "./utils";

export type SpotlightProps = {
    className?: string;
    size?: number;
    /** e.g. rgba(88, 101, 242, 0.55) */
    color?: string;
    enabled?: boolean;
};

export function Spotlight({
    className,
    size = 180,
    color = "rgba(88, 101, 242, 0.45)",
    enabled = true,
}: SpotlightProps) {
    const spotRef = useRef<HTMLDivElement | null>(null);
    const parentRef = useRef<HTMLElement | null>(null);

    useEffect(() => {
        const spot = spotRef.current;
        if (!spot || !enabled || prefersReducedMotion()) return;

        const parent = spot.parentElement;
        if (!parent) return;
        parentRef.current = parent;

        const prevPos = parent.style.position;
        if (getComputedStyle(parent).position === "static") {
            parent.style.position = "relative";
        }

        const onMove = (e: MouseEvent) => {
            const rect = parent.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            spot.style.opacity = "1";
            spot.style.left = `${x - size / 2}px`;
            spot.style.top = `${y - size / 2}px`;
        };
        const onLeave = () => {
            spot.style.opacity = "0";
        };

        parent.addEventListener("mousemove", onMove);
        parent.addEventListener("mouseleave", onLeave);
        return () => {
            parent.removeEventListener("mousemove", onMove);
            parent.removeEventListener("mouseleave", onLeave);
            if (prevPos) parent.style.position = prevPos;
        };
    }, [enabled, size]);

    if (!enabled || prefersReducedMotion()) return null;

    return (
        <div
            ref={spotRef}
            className={cn("at-spotlight", className)}
            style={{
                width: size,
                height: size,
                background: `radial-gradient(circle at center, ${color}, transparent 70%)`,
            }}
            aria-hidden
        />
    );
}

/** Padding shell so Spotlight reads as a border around the card. */
export function SpotlightBorder({
    children,
    className,
    enabled = true,
    color = "rgba(88, 101, 242, 0.55)",
}: {
    children: React.ReactNode;
    className?: string;
    enabled?: boolean;
    color?: string;
}) {
    return (
        <div className={cn("at-spotlight-border", className)}>
            <Spotlight enabled={enabled} color={color} size={200} />
            <div className="at-spotlight-border__inner">{children}</div>
        </div>
    );
}
