/**
 * Text Shimmer — highlight sweeps only across glyphs (background-clip: text).
 * Uses an inline-block wrapper so label + shine stay pixel-aligned.
 * @see https://motion-primitives.com/docs/text-shimmer
 */
import { React } from "@webpack/common";

import type { AnimContinuousMode } from "../../settings";
import { cn, observeInView, prefersReducedMotion } from "./utils";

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
    const reduced = prefersReducedMotion();
    const ref = React.useRef<HTMLElement | null>(null);

    // The shine runs an infinite background-position animation that repaints
    // every frame — pause it whenever the label is scrolled out of view.
    React.useEffect(() => {
        const el = ref.current;
        if (reduced || mode === "hover" || !el) return;
        const shine = el.querySelector(".at-text-shimmer__shine") as HTMLElement | null;
        if (!shine) return;
        return observeInView(el, visible => {
            shine.style.animationPlayState = visible ? "" : "paused";
        });
    }, [reduced, mode]);

    if (reduced) {
        return (
            // @ts-expect-error polymorphic
            <Tag className={className}>{children}</Tag>
        );
    }

    return (
        // @ts-expect-error polymorphic
        <Tag
            ref={ref as any}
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
