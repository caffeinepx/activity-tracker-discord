/**
 * TextEffect — word/char entrance (motion-primitives TextEffect lite).
 *
 * @see https://motion-primitives.com/docs/text-effect
 */
import { useEffect, useMemo, useRef } from "@webpack/common";
import { animate, stagger, type AnimationPlaybackControls } from "motion";

import { cn, EASE_OUT, prefersReducedMotion } from "./utils";

let effectIdSeq = 0;

export type TextEffectPreset = "fade" | "slide" | "blur" | "fade-in-blur" | "scale";

export type TextEffectProps = {
    children: string;
    className?: string;
    per?: "word" | "char" | "line";
    preset?: TextEffectPreset;
    delay?: number;
    trigger?: boolean;
    as?: keyof JSX.IntrinsicElements;
};

const PRESET_FROM: Record<TextEffectPreset, Record<string, string | number>> = {
    fade: { opacity: 0 },
    slide: { opacity: 0, transform: "translateY(10px)" },
    blur: { opacity: 0, filter: "blur(8px)" },
    "fade-in-blur": { opacity: 0, filter: "blur(8px)", transform: "translateY(10px)" },
    scale: { opacity: 0, transform: "scale(0.85)" },
};

const PRESET_TO: Record<TextEffectPreset, Record<string, string | number>> = {
    fade: { opacity: 1 },
    slide: { opacity: 1, transform: "translateY(0px)" },
    blur: { opacity: 1, filter: "blur(0px)" },
    "fade-in-blur": { opacity: 1, filter: "blur(0px)", transform: "translateY(0px)" },
    scale: { opacity: 1, transform: "scale(1)" },
};

export function TextEffect({
    children,
    className,
    per = "word",
    preset = "fade-in-blur",
    delay = 0,
    trigger = true,
    as: Tag = "span",
}: TextEffectProps) {
    const uniqueId = useRef(`mp-fx-${++effectIdSeq}`).current;
    const rootRef = useRef<HTMLElement | null>(null);
    const controlsRef = useRef<AnimationPlaybackControls | null>(null);

    const segments = useMemo(() => {
        if (per === "line") return children.split("\n");
        if (per === "char") return children.split("");
        return children.split(/(\s+)/).filter(Boolean);
    }, [children, per]);

    useEffect(() => {
        const root = rootRef.current;
        if (!root || !trigger) return;

        const nodes = Array.from(root.querySelectorAll<HTMLElement>("[data-mp-seg]"));
        if (!nodes.length) return;

        if (prefersReducedMotion()) {
            for (const n of nodes) {
                n.style.opacity = "1";
                n.style.filter = "";
                n.style.transform = "";
            }
            return;
        }

        const from = PRESET_FROM[preset];
        const to = PRESET_TO[preset];
        for (const n of nodes) {
            n.style.opacity = String(from.opacity ?? 0);
            if (from.transform) n.style.transform = String(from.transform);
            if (from.filter) n.style.filter = String(from.filter);
        }

        controlsRef.current?.stop();
        controlsRef.current = animate(nodes, to as any, {
            duration: 0.35,
            delay: stagger(per === "char" ? 0.02 : 0.05, { startDelay: delay }),
            ease: EASE_OUT,
        });

        return () => {
            controlsRef.current?.stop();
            controlsRef.current = null;
            for (const n of Array.from(root.querySelectorAll("[data-mp-seg]")) as HTMLElement[]) {
                n.style.opacity = "1";
                n.style.filter = "";
                n.style.transform = "";
            }
        };
    }, [children, per, preset, delay, trigger, segments.length]);

    return (
        // @ts-expect-error polymorphic
        <Tag
            ref={rootRef}
            className={cn("mp-text-effect", className)}
            aria-label={children}
        >
            {segments.map((seg, i) => (
                <span
                    key={`${uniqueId}-${i}`}
                    data-mp-seg=""
                    aria-hidden="true"
                    style={{
                        display: per === "line" ? "block" : "inline-block",
                        whiteSpace: "pre",
                    }}
                >
                    {seg === " " ? "\u00A0" : seg}
                </span>
            ))}
        </Tag>
    );
}
