/**
 * AnimatedGroup — motion-primitives style stagger for child lists.
 * Uses vanilla `motion` (animate/stagger) so it works inside Equicord
 * without a second React copy from motion/react.
 *
 * @see https://motion-primitives.com/docs/animated-group
 */
import { React, useEffect, useMemo, useRef } from "@webpack/common";
import { animate, stagger, type AnimationPlaybackControls } from "motion";

import { cn, EASE_OUT, prefersReducedMotion } from "./utils";

export type AnimatedGroupPreset =
    | "fade"
    | "slide"
    | "scale"
    | "blur"
    | "blur-slide";

export type AnimatedGroupProps = {
    children: React.ReactNode;
    className?: string;
    /** Remount / re-run key (section, day, filter, …). */
    animationKey?: string | number;
    preset?: AnimatedGroupPreset;
    /** Seconds between each child. */
    staggerDelay?: number;
    duration?: number;
    /** Cap how many children animate (perf for long log days). */
    maxAnimated?: number;
    as?: keyof JSX.IntrinsicElements;
};

type PresetTarget = Record<string, number | string | (number | string)[]>;

const PRESETS: Record<AnimatedGroupPreset, { from: PresetTarget; to: PresetTarget }> = {
    fade: {
        from: { opacity: 0 },
        to: { opacity: 1 },
    },
    slide: {
        from: { opacity: 0, transform: "translateY(14px)" },
        to: { opacity: 1, transform: "translateY(0px)" },
    },
    scale: {
        from: { opacity: 0, transform: "scale(0.94)" },
        to: { opacity: 1, transform: "scale(1)" },
    },
    blur: {
        from: { opacity: 0, filter: "blur(6px)" },
        to: { opacity: 1, filter: "blur(0px)" },
    },
    "blur-slide": {
        from: { opacity: 0, filter: "blur(6px)", transform: "translateY(12px)" },
        to: { opacity: 1, filter: "blur(0px)", transform: "translateY(0px)" },
    },
};

function resetItem(el: HTMLElement) {
    el.style.opacity = "1";
    el.style.transform = "";
    el.style.filter = "";
    el.style.willChange = "";
}

function resetAll(root: HTMLElement | null) {
    if (!root) return;
    for (const el of Array.from(root.children) as HTMLElement[]) resetItem(el);
}

export function AnimatedGroup({
    children,
    className,
    animationKey,
    preset = "blur-slide",
    staggerDelay = 0.045,
    duration = 0.34,
    maxAnimated = 24,
    as: Tag = "div",
}: AnimatedGroupProps) {
    const rootRef = useRef<HTMLElement | null>(null);
    const controlsRef = useRef<AnimationPlaybackControls | null>(null);
    // Only animate when animationKey changes — not on every parent re-render
    const prevKey = useRef<string | number | undefined>(Symbol("init") as any);

    const childArray = useMemo(() => React.Children.toArray(children), [children]);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;

        const keyChanged = prevKey.current !== animationKey;
        prevKey.current = animationKey;

        // Length-only updates (live log append) should not re-zero the whole list
        if (!keyChanged && controlsRef.current) return;

        controlsRef.current?.stop();
        controlsRef.current = null;

        const items = Array.from(root.children) as HTMLElement[];
        if (!items.length) return;

        if (prefersReducedMotion()) {
            resetAll(root);
            return;
        }

        const { from, to } = PRESETS[preset] ?? PRESETS["blur-slide"];
        const animated = items.slice(0, maxAnimated);
        const rest = items.slice(maxAnimated);

        for (const el of animated) {
            el.style.opacity = String(from.opacity ?? 0);
            if (from.transform) el.style.transform = String(from.transform);
            if (from.filter) el.style.filter = String(from.filter);
            el.style.willChange = "opacity, transform, filter";
        }
        for (const el of rest) resetItem(el);

        const controls = animate(animated, to as any, {
            duration,
            delay: stagger(staggerDelay, { startDelay: 0.02 }),
            ease: EASE_OUT,
        });
        controlsRef.current = controls;

        void controls.finished.then(() => {
            resetAll(root);
        }).catch(() => {
            resetAll(root);
        });

        return () => {
            controlsRef.current?.stop();
            controlsRef.current = null;
            // Never leave list rows stuck at opacity:0 after tab switch
            resetAll(root);
        };
    }, [animationKey, preset, staggerDelay, duration, maxAnimated, childArray.length]);

    return (
        // @ts-expect-error polymorphic tag
        <Tag
            ref={rootRef}
            className={cn("mp-animated-group", className)}
            data-mp-key={animationKey != null ? String(animationKey) : undefined}
        >
            {childArray}
        </Tag>
    );
}
