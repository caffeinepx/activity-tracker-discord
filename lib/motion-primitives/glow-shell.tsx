/**
 * Glow shell — glow sits BEHIND content (motion-primitives Glow Effect button / static bg pattern).
 * @see https://motion-primitives.com/docs/glow-effect
 */
import { React } from "@webpack/common";

import type { AnimContinuousMode } from "../../settings";
import { GlowEffect } from "./glow-effect";
import { cn, prefersReducedMotion } from "./utils";

export type GlowShellProps = {
    children: React.ReactNode;
    className?: string;
    contentClassName?: string;
    colors?: string[];
    mode?: "static" | "pulse" | "colorShift";
    continuousMode?: AnimContinuousMode;
    blurPx?: number;
    scale?: number;
    enabled?: boolean;
};

/**
 * Structure matches the docs examples:
 *   <div class="relative">
 *     <GlowEffect />   // absolute, behind
 *     <div class="relative">content</div>
 *   </div>
 */
export function GlowShell({
    children,
    className,
    contentClassName,
    colors = ["#0894FF", "#C959DD", "#FF2E54", "#FF9004"],
    mode = "static",
    continuousMode = "always",
    blurPx = 14,
    scale = 1,
    enabled = true,
}: GlowShellProps) {
    if (!enabled || prefersReducedMotion()) {
        return <div className={contentClassName}>{children}</div>;
    }

    // colorShift approximated as pulse with multi-stop gradient (no motion/react)
    const glowMode = mode === "colorShift" ? "pulse" : mode === "pulse" ? "pulse" : "static";

    return (
        <div className={cn("at-glow-shell", className)} style={{ ["--at-glow-scale" as any]: scale }}>
            <GlowEffect
                colors={colors}
                mode={glowMode}
                continuousMode={continuousMode}
                blurPx={blurPx}
                className="at-glow-shell__fx"
            />
            <div className={cn("at-glow-shell__content", contentClassName)}>
                {children}
            </div>
        </div>
    );
}
