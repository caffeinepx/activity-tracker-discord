/**
 * Animated Tabs — sliding highlight behind the hovered item.
 * Equicord-safe adaptation of motion-primitives Animated Background (Animated Tabs Hover).
 * Each direct child that should receive the pill needs data-at-tab.
 * @see https://motion-primitives.com/docs/animated-background
 */
import { React, useEffect, useRef } from "@webpack/common";
import { animate, type AnimationPlaybackControls } from "motion";

import { cn, prefersReducedMotion } from "./utils";

export type AnimatedTabsProps = {
    children: React.ReactNode;
    className?: string;
    enabled?: boolean;
    /** Retrigger pill measurement when layout of the tabs changes. */
    layoutKey?: string;
};

export function AnimatedTabs({
    children,
    className,
    enabled = true,
    layoutKey,
}: AnimatedTabsProps) {
    const rootRef = useRef<HTMLDivElement | null>(null);
    const pillRef = useRef<HTMLDivElement | null>(null);
    const controlsRef = useRef<AnimationPlaybackControls | null>(null);
    const hoverId = useRef<string | null>(null);

    useEffect(() => {
        const root = rootRef.current;
        const pill = pillRef.current;
        if (!root || !pill) return;

        const moveTo = (el: HTMLElement | null) => {
            if (!el || !enabled || prefersReducedMotion()) {
                pill.style.opacity = "0";
                return;
            }
            const rootBox = root.getBoundingClientRect();
            const box = el.getBoundingClientRect();
            const next = {
                left: box.left - rootBox.left + root.scrollLeft,
                top: box.top - rootBox.top + root.scrollTop,
                width: box.width,
                height: box.height,
            };
            pill.style.opacity = "1";
            controlsRef.current?.stop();
            controlsRef.current = animate(
                pill,
                {
                    left: `${next.left}px`,
                    top: `${next.top}px`,
                    width: `${next.width}px`,
                    height: `${next.height}px`,
                } as any,
                { type: "spring", bounce: 0.18, duration: 0.45 } as any
            );
        };

        const tabFromEvent = (target: EventTarget | null) => {
            const node = target as HTMLElement | null;
            const tab = node?.closest?.("[data-at-tab]") as HTMLElement | null;
            if (!tab || !root.contains(tab)) return null;
            return tab;
        };

        const onOver = (event: MouseEvent) => {
            const tab = tabFromEvent(event.target);
            if (!tab) return;
            const id = tab.getAttribute("data-at-tab");
            if (!id || id === hoverId.current) return;
            hoverId.current = id;
            moveTo(tab);
        };

        const onLeave = () => {
            hoverId.current = null;
            controlsRef.current?.stop();
            pill.style.opacity = "0";
        };

        root.addEventListener("mouseover", onOver);
        root.addEventListener("mouseleave", onLeave);

        if (hoverId.current) {
            const current = root.querySelector(`[data-at-tab="${hoverId.current}"]`) as HTMLElement | null;
            moveTo(current);
        }

        return () => {
            root.removeEventListener("mouseover", onOver);
            root.removeEventListener("mouseleave", onLeave);
            controlsRef.current?.stop();
        };
        // `children` deliberately excluded: with it, every parent render
        // re-attached listeners and re-measured (forced layout). layoutKey
        // is the explicit re-measure signal.
    }, [enabled, layoutKey]);

    return (
        <div ref={rootRef} className={cn("at-tabs", className)}>
            <div ref={pillRef} className="at-tabs__pill" aria-hidden />
            {children}
        </div>
    );
}
