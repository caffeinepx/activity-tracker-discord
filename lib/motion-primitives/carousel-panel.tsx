/**
 * CarouselPanel — directional slide between keyed panels (day / section / tab).
 * Inspired by motion-primitives Carousel, Equicord-safe (vanilla motion).
 * @see https://motion-primitives.com/docs/carousel
 */
import { React, useEffect, useRef, useState } from "@webpack/common";
import { animate, type AnimationPlaybackControls } from "motion";

import { cn, EASE_OUT, prefersReducedMotion } from "./utils";

export type CarouselPanelProps = {
    children: React.ReactNode;
    /** Changes when the “slide” should advance. */
    panelKey: string | number;
    /** Higher = slide left (forward); lower = slide right (back). */
    order: number;
    className?: string;
    enabled?: boolean;
    duration?: number;
};

export function CarouselPanel({
    children,
    panelKey,
    order,
    className,
    enabled = true,
    duration = 0.32,
}: CarouselPanelProps) {
    const [displayed, setDisplayed] = useState(children);
    const [displayedKey, setDisplayedKey] = useState(panelKey);
    const prevOrder = useRef(order);
    const prevKey = useRef(panelKey);
    const childrenRef = useRef(children);
    childrenRef.current = children;
    const wrapRef = useRef<HTMLDivElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const controlsRef = useRef<AnimationPlaybackControls | null>(null);
    const running = useRef(false);

    // Keep displayed children in sync when same key re-renders (live log updates)
    useEffect(() => {
        if (panelKey === displayedKey && !running.current) {
            setDisplayed(children);
        }
    }, [children, panelKey, displayedKey]);

    useEffect(() => {
        if (panelKey === prevKey.current) return;

        const dir = order >= prevOrder.current ? 1 : -1;
        prevOrder.current = order;
        prevKey.current = panelKey;
        const nextChildren = childrenRef.current;

        const el = panelRef.current;
        if (!enabled || !el || prefersReducedMotion()) {
            setDisplayed(nextChildren);
            setDisplayedKey(panelKey);
            return;
        }

        running.current = true;
        controlsRef.current?.stop();

        const outX = dir > 0 ? -28 : 28;
        const inX = dir > 0 ? 36 : -36;

        const outAnim = animate(
            el,
            { opacity: 0, transform: `translateX(${outX}px)` },
            { duration: duration * 0.42, ease: EASE_OUT }
        );
        controlsRef.current = outAnim;

        let cancelled = false;
        void outAnim.finished.then(() => {
            if (cancelled) return;
            setDisplayed(childrenRef.current);
            setDisplayedKey(panelKey);
            requestAnimationFrame(() => {
                const node = panelRef.current;
                if (!node || cancelled) {
                    running.current = false;
                    return;
                }
                node.style.opacity = "0";
                node.style.transform = `translateX(${inX}px)`;
                const inAnim = animate(
                    node,
                    { opacity: 1, transform: "translateX(0px)" },
                    { duration: duration * 0.7, ease: EASE_OUT }
                );
                controlsRef.current = inAnim;
                void inAnim.finished.finally(() => {
                    running.current = false;
                    if (node) {
                        node.style.opacity = "1";
                        node.style.transform = "";
                    }
                });
            });
        }).catch(() => {
            running.current = false;
            setDisplayed(childrenRef.current);
            setDisplayedKey(panelKey);
        });

        return () => {
            cancelled = true;
            controlsRef.current?.stop();
            running.current = false;
            if (panelRef.current) {
                panelRef.current.style.opacity = "1";
                panelRef.current.style.transform = "";
            }
        };
    }, [panelKey, order, enabled, duration]);

    return (
        <div ref={wrapRef} className={cn("at-carousel", className)}>
            <div ref={panelRef} className="at-carousel__panel">
                {displayed}
            </div>
        </div>
    );
}
