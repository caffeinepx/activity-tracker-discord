/**
 * Glow Effect — absolute bloom meant to sit BEHIND a sibling content layer.
 * Use GlowShell for the docs pattern (outer glow around a card/button/tooltip).
 * @see https://motion-primitives.com/docs/glow-effect
 */
import { React } from "@webpack/common";

import type { AnimContinuousMode } from "../../settings";
import { cn, prefersReducedMotion } from "./utils";

export type GlowEffectProps = {
    className?: string;
    colors?: string[];
    mode?: "static" | "pulse";
    continuousMode?: AnimContinuousMode;
    blurPx?: number;
};

export function GlowEffect({
    className,
    colors = ["#f23f43", "#a51d23"],
    mode = "static",
    continuousMode = "subtle",
    blurPx = 18,
}: GlowEffectProps) {
    if (prefersReducedMotion()) return null;

    const gradient = mode === "pulse"
        ? `radial-gradient(circle at 50% 50%, ${colors[0]} 0%, ${colors[1] ?? colors[0]} 40%, transparent 70%)`
        : `linear-gradient(135deg, ${colors.join(", ")})`;

    return (
        <div
            className={cn(
                "at-glow",
                mode === "pulse" && "at-glow--pulse",
                continuousMode === "hover" && "at-glow--hover-only",
                continuousMode === "subtle" && "at-glow--subtle",
                className
            )}
            style={{
                background: gradient,
                filter: `blur(${blurPx}px)`,
            }}
            aria-hidden
        />
    );
}
