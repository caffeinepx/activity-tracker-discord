/**
 * Border Trail — looping highlight that rides the border (offset-path).
 * Shared by presence log chips + sidebar presence badge.
 * @see https://motion-primitives.com/docs/border-trail
 */
import { React, useEffect, useRef } from "@webpack/common";

import type { AnimContinuousMode } from "../../settings";
import { cn, prefersReducedMotion } from "./utils";

export type BorderTrailProps = {
    className?: string;
    /** Trail color (status-tinted). */
    color?: string;
    size?: number;
    /** Seconds per loop. */
    duration?: number;
    mode?: AnimContinuousMode;
    /** When mode is subtle, pause when not intersecting. */
    observeRoot?: Element | null;
};

export function BorderTrail({
    className,
    color = "#23a559",
    size = 28,
    duration = 4.5,
    mode = "subtle",
    observeRoot,
}: BorderTrailProps) {
    const ref = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el || prefersReducedMotion()) {
            if (el) el.style.animationPlayState = "paused";
            return;
        }

        const dot = el.querySelector(".at-border-trail__dot") as HTMLElement | null;
        const targetAnim = dot ?? el;

        if (mode === "always") {
            targetAnim.style.animationPlayState = "running";
            return;
        }

        if (mode === "hover") {
            targetAnim.style.animationPlayState = "paused";
            return;
        }

        // subtle — pause when off-screen
        const target = observeRoot ?? el.parentElement;
        if (!target || typeof IntersectionObserver === "undefined") {
            targetAnim.style.animationPlayState = "running";
            return;
        }

        const io = new IntersectionObserver(
            ([entry]) => {
                targetAnim.style.animationPlayState = entry.isIntersecting ? "running" : "paused";
            },
            { threshold: 0.15 }
        );
        io.observe(target);
        return () => io.disconnect();
    }, [mode, observeRoot]);

    if (prefersReducedMotion()) return null;

    return (
        <div
            ref={ref}
            className={cn("at-border-trail", className)}
            style={{
                ["--at-trail-color" as any]: color,
                ["--at-trail-size" as any]: `${size}px`,
                ["--at-trail-duration" as any]: `${duration}s`,
            }}
            aria-hidden
        >
            <span className="at-border-trail__dot" />
        </div>
    );
}

export function statusTrailColor(status?: string): string {
    const s = (status ?? "online").toLowerCase();
    if (s === "idle") return "#f0b232";
    if (s === "dnd") return "#f23f43";
    if (s === "offline" || s === "invisible") return "#80848e";
    return "#23a559";
}
