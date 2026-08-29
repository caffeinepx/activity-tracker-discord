/**
 * Text Shimmer — highlight sweeps only across glyphs (background-clip: text).
 * Uses an inline-block wrapper so label + shine stay pixel-aligned.
 * @see https://motion-primitives.com/docs/text-shimmer
 */
import { React } from "@webpack/common";

import type { AnimContinuousMode } from "../../settings";
import { cn, prefersReducedMotion } from "./utils";

export type TextShimmerProps = {
    children: string;
    className?: string;
    highlightColor?: string;
    duration?: number;
    mode?: AnimContinuousMode;
    as?: keyof JSX.IntrinsicElements;
};

export function TextShimmer({
    children,
    className,
    highlightColor = "#ffffff",
    duration = 1.65,
    mode = "subtle",
    as: Tag = "span",
}: TextShimmerProps) {
    if (prefersReducedMotion()) {
        return (
            // @ts-expect-error polymorphic
            <Tag className={className}>{children}</Tag>
        );
    }

    return (
        // @ts-expect-error polymorphic
        <Tag
            className={cn(
                "at-text-shimmer",
                mode === "hover" && "at-text-shimmer--hover-only",
                mode === "subtle" && "at-text-shimmer--subtle",
                mode === "always" && "at-text-shimmer--always",
                className
            )}
            style={{
                ["--at-shimmer-highlight" as any]: highlightColor,
                ["--at-shimmer-duration" as any]: `${duration}s`,
            }}
        >
            <span className="at-text-shimmer__label">{children}</span>
            <span className="at-text-shimmer__shine" aria-hidden="true">{children}</span>
        </Tag>
    );
}
