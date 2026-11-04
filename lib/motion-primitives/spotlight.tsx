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
        const changedPosition = getComputedStyle(parent).position === "static";
        if (changedPosition) {
            parent.style.position = "relative";
        }

        // Batch to one layout read + write per frame — raw mousemove caused
        // read-after-write layout thrash on a blurred element.
        let frame = 0;
        let pending: { x: number; y: number } | null = null;
        const onMove = (e: MouseEvent) => {
            pending = { x: e.clientX, y: e.clientY };
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                if (!pending) return;
                const rect = parent.getBoundingClientRect();
                spot.style.opacity = "1";
                spot.style.left = `${pending.x - rect.left - size / 2}px`;
                spot.style.top = `${pending.y - rect.top - size / 2}px`;
            });
        };
        const onLeave = () => {
            pending = null;
            spot.style.opacity = "0";
        };

        parent.addEventListener("mousemove", onMove);
        parent.addEventListener("mouseleave", onLeave);
        return () => {
            cancelAnimationFrame(frame);
            parent.removeEventListener("mousemove", onMove);
            parent.removeEventListener("mouseleave", onLeave);
            // Restore the exact prior inline value (including empty string) —
            // the old check left `position: relative` behind permanently.
            if (changedPosition) parent.style.position = prevPos;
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
