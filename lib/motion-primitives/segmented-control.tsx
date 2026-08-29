/**
 * Segmented Control — sliding pill behind the active option.
 * Equicord-safe adaptation of motion-primitives Animated Background / Segmented Control.
 * @see https://motion-primitives.com/docs/animated-background
 */
import { React, useEffect, useLayoutEffect, useRef } from "@webpack/common";
import { animate, type AnimationPlaybackControls } from "motion";

import { cn, EASE_OUT, prefersReducedMotion } from "./utils";

export type SegmentedControlProps = {
    children: React.ReactNode;
    className?: string;
    /** Id of the active segment (matches data-at-seg on a child). */
    activeId: string;
    /** Disable the sliding pill (static active styles only). */
    enabled?: boolean;
    pillClassName?: string;
};

export function SegmentedControl({
    children,
    className,
    activeId,
    enabled = true,
    pillClassName,
}: SegmentedControlProps) {
    const rootRef = useRef<HTMLDivElement | null>(null);
    const pillRef = useRef<HTMLDivElement | null>(null);
    const controlsRef = useRef<AnimationPlaybackControls | null>(null);
    const first = useRef(true);

    useLayoutEffect(() => {
        const root = rootRef.current;
        const pill = pillRef.current;
        if (!root || !pill || !enabled || prefersReducedMotion()) {
            if (pill) pill.style.opacity = "0";
            return;
        }

        const safeId = String(activeId).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
        const active = root.querySelector(`[data-at-seg="${safeId}"]`) as HTMLElement | null;
        if (!active) {
            pill.style.opacity = "0";
            return;
        }

        const rootBox = root.getBoundingClientRect();
        const box = active.getBoundingClientRect();
        const next = {
            left: box.left - rootBox.left + root.scrollLeft,
            top: box.top - rootBox.top + root.scrollTop,
            width: box.width,
            height: box.height,
        };

        pill.style.opacity = "1";

        if (first.current) {
            first.current = false;
            pill.style.left = `${next.left}px`;
            pill.style.top = `${next.top}px`;
            pill.style.width = `${next.width}px`;
            pill.style.height = `${next.height}px`;
            return;
        }

        controlsRef.current?.stop();
        controlsRef.current = animate(
            pill,
            {
                left: `${next.left}px`,
                top: `${next.top}px`,
                width: `${next.width}px`,
                height: `${next.height}px`,
            } as any,
            { duration: 0.28, ease: EASE_OUT }
        );
    }, [activeId, enabled, children]);

    useEffect(() => () => {
        controlsRef.current?.stop();
    }, []);

    return (
        <div ref={rootRef} className={cn("at-seg", className)}>
            {enabled && (
                <div
                    ref={pillRef}
                    className={cn("at-seg__pill", pillClassName)}
                    aria-hidden
                />
            )}
            {children}
        </div>
    );
}
