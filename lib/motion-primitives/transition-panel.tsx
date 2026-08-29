/**
 * TransitionPanel — cross-fade / slide between indexed panels.
 * Always restores visibility if a transition is cancelled mid-flight.
 *
 * @see https://motion-primitives.com/docs/transition-panel
 */
import { React, useEffect, useRef, useState } from "@webpack/common";
import { animate, type AnimationPlaybackControls } from "motion";

import { cn, EASE_OUT, prefersReducedMotion } from "./utils";

export type TransitionPanelProps = {
    children: React.ReactNode[];
    activeIndex: number;
    className?: string;
    /** Direction hint: 1 = forward, -1 = back. Auto if omitted. */
    direction?: 1 | -1;
    duration?: number;
};

function resetPanel(el: HTMLElement | null) {
    if (!el) return;
    el.style.opacity = "1";
    el.style.transform = "";
    el.style.willChange = "";
}

export function TransitionPanel({
    children,
    activeIndex,
    className,
    direction,
    duration = 0.28,
}: TransitionPanelProps) {
    const [displayed, setDisplayed] = useState(activeIndex);
    const prevIndex = useRef(activeIndex);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const controlsRef = useRef<AnimationPlaybackControls | null>(null);
    const running = useRef(false);

    useEffect(() => {
        if (activeIndex === prevIndex.current) return;

        if (running.current) {
            controlsRef.current?.stop();
            running.current = false;
            prevIndex.current = activeIndex;
            setDisplayed(activeIndex);
            resetPanel(panelRef.current);
            return;
        }

        const dir = direction ?? (activeIndex > prevIndex.current ? 1 : -1);
        const from = prevIndex.current;
        prevIndex.current = activeIndex;

        const el = panelRef.current;
        if (!el || prefersReducedMotion() || from === activeIndex) {
            setDisplayed(activeIndex);
            resetPanel(el);
            return;
        }

        running.current = true;
        controlsRef.current?.stop();

        const outY = dir > 0 ? -8 : 8;
        const inY = dir > 0 ? 10 : -10;

        el.style.willChange = "opacity, transform";
        const outAnim = animate(
            el,
            { opacity: 0, transform: `translateY(${outY}px)` },
            { duration: duration * 0.45, ease: EASE_OUT }
        );
        controlsRef.current = outAnim;

        let cancelled = false;
        void outAnim.finished.then(() => {
            if (cancelled) return;
            setDisplayed(activeIndex);
            requestAnimationFrame(() => {
                const node = panelRef.current;
                if (!node || cancelled) {
                    running.current = false;
                    resetPanel(node);
                    return;
                }
                node.style.opacity = "0";
                node.style.transform = `translateY(${inY}px)`;
                const inAnim = animate(
                    node,
                    { opacity: 1, transform: "translateY(0px)" },
                    { duration: duration * 0.7, ease: EASE_OUT }
                );
                controlsRef.current = inAnim;
                void inAnim.finished.then(() => {
                    running.current = false;
                    resetPanel(node);
                }).catch(() => {
                    running.current = false;
                    resetPanel(node);
                });
            });
        }).catch(() => {
            running.current = false;
            setDisplayed(activeIndex);
            resetPanel(panelRef.current);
        });

        return () => {
            cancelled = true;
            controlsRef.current?.stop();
            running.current = false;
            resetPanel(panelRef.current);
        };
    }, [activeIndex, direction, duration]);

    const panel = children[displayed] ?? children[0] ?? null;

    return (
        <div ref={panelRef} className={cn("mp-transition-panel", className)}>
            {panel}
        </div>
    );
}
