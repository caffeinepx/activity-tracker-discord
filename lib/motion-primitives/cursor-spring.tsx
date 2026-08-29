/**
 * CursorSpring — soft spring-follow orb while hovering a parent (profile preview).
 * Inspired by motion-primitives Cursor (attachToParent + spring).
 * @see https://motion-primitives.com/docs/cursor
 */
import { React, useEffect, useRef } from "@webpack/common";
import { animate, type AnimationPlaybackControls } from "motion";

import { cn, prefersReducedMotion } from "./utils";

export type CursorSpringProps = {
    className?: string;
    size?: number;
    color?: string;
    enabled?: boolean;
    /** Spring stiffness feel via duration of each chase step */
    stiffness?: number;
};

export function CursorSpring({
    className,
    size = 22,
    color = "rgba(88, 101, 242, 0.55)",
    enabled = true,
    stiffness = 280,
}: CursorSpringProps) {
    const orbRef = useRef<HTMLDivElement | null>(null);
    const pos = useRef({ x: 0, y: 0 });
    const target = useRef({ x: 0, y: 0 });
    const raf = useRef(0);
    const controlsRef = useRef<AnimationPlaybackControls | null>(null);

    useEffect(() => {
        const orb = orbRef.current;
        if (!orb || !enabled || prefersReducedMotion()) return;

        const parent = orb.parentElement;
        if (!parent) return;

        const prevCursor = parent.style.cursor;
        let visible = false;

        const tick = () => {
            const dx = target.current.x - pos.current.x;
            const dy = target.current.y - pos.current.y;
            // critically-damped-ish chase
            pos.current.x += dx * 0.18;
            pos.current.y += dy * 0.18;
            orb.style.transform = `translate(${pos.current.x - size / 2}px, ${pos.current.y - size / 2}px)`;
            raf.current = requestAnimationFrame(tick);
        };

        const onEnter = (e: MouseEvent) => {
            visible = true;
            parent.style.cursor = "none";
            orb.style.opacity = "1";
            const rect = parent.getBoundingClientRect();
            pos.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
            target.current = { ...pos.current };
            cancelAnimationFrame(raf.current);
            raf.current = requestAnimationFrame(tick);
        };
        const onMove = (e: MouseEvent) => {
            if (!visible) return;
            const rect = parent.getBoundingClientRect();
            target.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        };
        const onLeave = () => {
            visible = false;
            parent.style.cursor = prevCursor;
            orb.style.opacity = "0";
            cancelAnimationFrame(raf.current);
        };

        if (getComputedStyle(parent).position === "static") {
            parent.style.position = "relative";
        }

        parent.addEventListener("mouseenter", onEnter);
        parent.addEventListener("mousemove", onMove);
        parent.addEventListener("mouseleave", onLeave);

        return () => {
            cancelAnimationFrame(raf.current);
            controlsRef.current?.stop();
            parent.removeEventListener("mouseenter", onEnter);
            parent.removeEventListener("mousemove", onMove);
            parent.removeEventListener("mouseleave", onLeave);
            parent.style.cursor = prevCursor;
        };
    }, [enabled, size, stiffness]);

    if (!enabled || prefersReducedMotion()) return null;

    return (
        <div
            ref={orbRef}
            className={cn("at-cursor-spring", className)}
            style={{
                width: size,
                height: size,
                background: color,
                boxShadow: `0 0 18px ${color}`,
            }}
            aria-hidden
        />
    );
}
