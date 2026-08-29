/**
 * TextMorph — fluid text swap (blur + fade + slight rise).
 * Inspired by motion-primitives TextMorph / TextEffect, Equicord-safe.
 *
 * @see https://motion-primitives.com/docs/text-morph
 */
import { useEffect, useMemo, useRef } from "@webpack/common";
import { animate, stagger, type AnimationPlaybackControls } from "motion";

import { cn, EASE_OUT, prefersReducedMotion } from "./utils";

let morphIdSeq = 0;

export type TextMorphProps = {
    children: string;
    className?: string;
    style?: Record<string, string | number>;
    as?: keyof JSX.IntrinsicElements;
    /** Animate per character (default) or swap the whole string. */
    per?: "char" | "word" | "line";
};

export function TextMorph({
    children,
    className,
    style,
    as: Tag = "span",
    per = "char",
}: TextMorphProps) {
    const uniqueId = useRef(`mp-morph-${++morphIdSeq}`).current;
    const rootRef = useRef<HTMLElement | null>(null);
    const prevText = useRef(children);
    const controlsRef = useRef<AnimationPlaybackControls | null>(null);

    const segments = useMemo(() => {
        if (per === "word") {
            return children.split(/(\s+)/).filter(s => s.length > 0);
        }
        if (per === "line") {
            return children.split("\n");
        }
        return children.split("");
    }, [children, per]);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;

        const changed = prevText.current !== children;
        prevText.current = children;

        if (!changed || prefersReducedMotion()) return;

        const nodes = Array.from(root.querySelectorAll<HTMLElement>("[data-mp-seg]"));
        if (!nodes.length) return;

        controlsRef.current?.stop();
        for (const n of nodes) {
            n.style.opacity = "0";
            n.style.filter = "blur(5px)";
            n.style.transform = "translateY(4px)";
        }

        controlsRef.current = animate(
            nodes,
            { opacity: 1, filter: "blur(0px)", transform: "translateY(0px)" },
            {
                duration: 0.32,
                delay: stagger(per === "char" ? 0.012 : 0.04, { startDelay: 0.01 }),
                ease: EASE_OUT,
            }
        );

        return () => {
            controlsRef.current?.stop();
            controlsRef.current = null;
            for (const n of Array.from(root.querySelectorAll("[data-mp-seg]")) as HTMLElement[]) {
                n.style.opacity = "1";
                n.style.filter = "";
                n.style.transform = "";
            }
        };
    }, [children, per, segments.length]);

    return (
        // @ts-expect-error polymorphic
        <Tag
            ref={rootRef}
            className={cn("mp-text-morph", className)}
            style={{ display: "inline", ...style }}
            aria-label={children}
        >
            {segments.map((seg, i) => (
                <span
                    key={`${uniqueId}-${i}-${seg === " " ? "sp" : seg}`}
                    data-mp-seg=""
                    aria-hidden="true"
                    style={{
                        display: seg === "\n" ? "block" : "inline-block",
                        whiteSpace: "pre",
                    }}
                >
                    {seg === " " ? "\u00A0" : seg}
                </span>
            ))}
        </Tag>
    );
}
