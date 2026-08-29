/**
 * FadeIn — one-shot entrance animation for islands / empty states / cards.
 * Never leaves the node stuck invisible if the animation is cancelled.
 */
import { React, useEffect, useRef } from "@webpack/common";
import { animate, type AnimationPlaybackControls } from "motion";

import { cn, EASE_OUT, prefersReducedMotion } from "./utils";

export type FadeInProps = {
    children: React.ReactNode;
    className?: string;
    style?: Record<string, any>;
    /** Re-run when this changes. */
    animationKey?: string | number;
    delay?: number;
    duration?: number;
    y?: number;
    as?: keyof JSX.IntrinsicElements;
};

function resetVisible(el: HTMLElement | null) {
    if (!el) return;
    el.style.opacity = "1";
    el.style.transform = "";
    el.style.filter = "";
    el.style.willChange = "";
}

export function FadeIn({
    children,
    className,
    style,
    animationKey,
    delay = 0,
    duration = 0.36,
    y = 10,
    as: Tag = "div",
}: FadeInProps) {
    const ref = useRef<HTMLElement | null>(null);
    const controlsRef = useRef<AnimationPlaybackControls | null>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        controlsRef.current?.stop();
        controlsRef.current = null;

        if (prefersReducedMotion()) {
            resetVisible(el);
            return;
        }

        el.style.opacity = "0";
        el.style.transform = `translateY(${y}px)`;
        el.style.willChange = "opacity, transform";

        const controls = animate(
            el,
            { opacity: 1, transform: "translateY(0px)" },
            { duration, delay, ease: EASE_OUT }
        );
        controlsRef.current = controls;

        void controls.finished.then(() => {
            // Drop inline transform so flex/scroll layout stays healthy
            if (ref.current === el) {
                el.style.transform = "";
                el.style.willChange = "";
                el.style.opacity = "1";
            }
        }).catch(() => {
            resetVisible(el);
        });

        return () => {
            controlsRef.current?.stop();
            controlsRef.current = null;
            // Critical: cancelled animations must not leave opacity:0
            resetVisible(el);
        };
    }, [animationKey, delay, duration, y]);

    return (
        // @ts-expect-error polymorphic
        <Tag ref={ref} className={cn("mp-fade-in", className)} style={style}>
            {children}
        </Tag>
    );
}
