/**
 * Accordion — reliable height collapse (measured max-height).
 */
import { React, useEffect, useRef } from "@webpack/common";

import { cn, prefersReducedMotion } from "./utils";

export type AccordionProps = {
    open: boolean;
    children: React.ReactNode;
    className?: string;
};

export function Accordion({ open, children, className }: AccordionProps) {
    const outerRef = useRef<HTMLDivElement | null>(null);
    const innerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const outer = outerRef.current;
        const inner = innerRef.current;
        if (!outer || !inner) return;

        if (prefersReducedMotion()) {
            outer.style.maxHeight = open ? "none" : "0px";
            outer.style.opacity = open ? "1" : "0";
            return;
        }

        if (open) {
            // Expand to content height, then clear so growth isn't clipped
            const h = inner.scrollHeight;
            outer.style.maxHeight = `${Math.max(h, 1)}px`;
            outer.style.opacity = "1";
            const onEnd = () => {
                if (outerRef.current && open) outerRef.current.style.maxHeight = "none";
            };
            outer.addEventListener("transitionend", onEnd, { once: true });
            return () => outer.removeEventListener("transitionend", onEnd);
        }

        // Collapse: if maxHeight is none, pin to current height first for transition
        if (outer.style.maxHeight === "none" || !outer.style.maxHeight) {
            outer.style.maxHeight = `${inner.scrollHeight}px`;
            // force reflow
            void outer.offsetHeight;
        }
        outer.style.maxHeight = "0px";
        outer.style.opacity = "0";
        // `children` excluded: it re-measured scrollHeight on every parent
        // render. Once opened, maxHeight is cleared to "none" so content
        // growth is never clipped anyway.
    }, [open]);

    return (
        <div
            ref={outerRef}
            className={cn("at-accordion", open && "at-accordion--open", className)}
            aria-hidden={!open}
        >
            <div ref={innerRef} className="at-accordion__inner">
                {children}
            </div>
        </div>
    );
}
