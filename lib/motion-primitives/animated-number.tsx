/**
 * AnimatedNumber — spring-ish count toward a target value.
 * Adapted from motion-primitives for Equicord (vanilla motion).
 *
 * @see https://motion-primitives.com/docs/animated-number
 */
import { useEffect, useRef } from "@webpack/common";
import { animate, type AnimationPlaybackControls } from "motion";

import { cn, prefersReducedMotion } from "./utils";

export type AnimatedNumberProps = {
    value: number;
    className?: string;
    /** Format the displayed number (default: rounded locale string). */
    format?: (n: number) => string;
    duration?: number;
    as?: keyof JSX.IntrinsicElements;
};

export function AnimatedNumber({
    value,
    className,
    format = n => Math.round(n).toLocaleString(),
    duration = 0.55,
    as: Tag = "span",
}: AnimatedNumberProps) {
    const ref = useRef<HTMLElement | null>(null);
    const current = useRef(value);
    const controlsRef = useRef<AnimationPlaybackControls | null>(null);
    const formatRef = useRef(format);
    formatRef.current = format;

    // Initial paint
    useEffect(() => {
        if (ref.current) ref.current.textContent = formatRef.current(current.current);
    }, []);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        if (prefersReducedMotion()) {
            current.current = value;
            el.textContent = formatRef.current(value);
            return;
        }

        controlsRef.current?.stop();
        const from = current.current;
        controlsRef.current = animate(from, value, {
            duration,
            ease: [0.22, 1, 0.36, 1],
            onUpdate: latest => {
                current.current = latest;
                el.textContent = formatRef.current(latest);
            },
        });

        return () => {
            controlsRef.current?.stop();
        };
    }, [value, duration]);

    return (
        // @ts-expect-error polymorphic
        <Tag
            ref={ref}
            className={cn("mp-animated-number", className)}
            style={{ fontVariantNumeric: "tabular-nums" }}
        >
            {format(value)}
        </Tag>
    );
}
