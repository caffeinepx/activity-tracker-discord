/**
 * Cursor with image and spring — follows the pointer only while the parent is hovered.
 * Equicord-safe adaptation of motion-primitives Cursor (attachToParent + spring).
 * @see https://motion-primitives.com/docs/cursor
 */
import { React, ReactDOM, useEffect, useRef, useState } from "@webpack/common";

import { cn, prefersReducedMotion } from "./utils";

/** Small rounded image used as the header cursor (Cursor with image). */
export const CURSOR_TILE_SRC = "data:image/svg+xml," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72">
        <defs>
            <linearGradient id="g" x1="8" y1="4" x2="68" y2="70" gradientUnits="userSpaceOnUse">
                <stop stop-color="#9aa6ff"/>
                <stop offset="0.45" stop-color="#5865f2"/>
                <stop offset="1" stop-color="#3a2f7a"/>
            </linearGradient>
        </defs>
        <rect width="72" height="72" rx="18" fill="url(#g)"/>
        <circle cx="28" cy="28" r="10" fill="#fff" fill-opacity="0.92"/>
        <circle cx="48" cy="26" r="6" fill="#fff" fill-opacity="0.55"/>
        <rect x="16" y="46" width="40" height="8" rx="4" fill="#fff" fill-opacity="0.82"/>
    </svg>`
);

const PLUS_SRC = "data:image/svg+xml," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
        <rect width="28" height="28" rx="14" fill="#111214"/>
        <path d="M13 7h2v6h6v2h-6v6h-2v-6H7v-2h6V7z" fill="#ffffff"/>
    </svg>`
);

export type CursorFollowProps = {
    className?: string;
    enabled?: boolean;
    /** Image shown as the cursor. Defaults to the header tile. */
    imageSrc?: string;
    imageAlt?: string;
    /** Optional label beside the image (profile "Expand details"). */
    label?: string;
    /** plus = plus-icon image + label, anchored just off the pointer. image = centered photo cursor. */
    variant?: "image" | "plus";
    stiffness?: number;
    damping?: number;
};

export function CursorFollow({
    className,
    enabled = true,
    imageSrc,
    imageAlt = "",
    label,
    variant = "image",
    stiffness = 90,
    damping = 16,
}: CursorFollowProps) {
    const anchorRef = useRef<HTMLSpanElement | null>(null);
    const cursorRef = useRef<HTMLDivElement | null>(null);
    const [visible, setVisible] = useState(false);
    const pos = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
    const target = useRef({ x: 0, y: 0 });
    const raf = useRef(0);
    const lastTime = useRef<number | undefined>(undefined);
    const running = useRef(false);

    useEffect(() => {
        const anchor = anchorRef.current;
        const parent = anchor?.parentElement;
        if (!parent || !enabled) return;

        const prevCursor = parent.style.cursor;
        const reduced = prefersReducedMotion();

        const paint = () => {
            const cursor = cursorRef.current;
            if (!cursor) return;
            const offset = variant === "plus" ? "translate(12px, 16px)" : "translate(-50%, -50%)";
            cursor.style.transform = `translate(${pos.current.x}px, ${pos.current.y}px) ${offset}`;
        };

        const stopLoop = () => {
            cancelAnimationFrame(raf.current);
            running.current = false;
            lastTime.current = undefined;
        };

        const tick = (now: number) => {
            const last = lastTime.current;
            lastTime.current = now;
            const dt = Math.min(0.032, Math.max(0.008, last ? (now - last) / 1000 : 0.016));
            if (reduced) {
                pos.current.x = target.current.x;
                pos.current.y = target.current.y;
                pos.current.vx = 0;
                pos.current.vy = 0;
                paint();
                running.current = false;
                return;
            }
            const ax = stiffness * (target.current.x - pos.current.x) - damping * pos.current.vx;
            const ay = stiffness * (target.current.y - pos.current.y) - damping * pos.current.vy;
            pos.current.vx += ax * dt;
            pos.current.vy += ay * dt;
            pos.current.x += pos.current.vx * dt;
            pos.current.y += pos.current.vy * dt;
            paint();

            // Spring settled and pointer still — idle instead of burning a
            // frame loop until mouseleave; any move restarts the loop.
            const settled =
                Math.abs(target.current.x - pos.current.x) < 0.1
                && Math.abs(target.current.y - pos.current.y) < 0.1
                && Math.abs(pos.current.vx) < 0.5
                && Math.abs(pos.current.vy) < 0.5;
            if (settled) {
                pos.current.x = target.current.x;
                pos.current.y = target.current.y;
                pos.current.vx = 0;
                pos.current.vy = 0;
                paint();
                running.current = false;
                return;
            }
            raf.current = requestAnimationFrame(tick);
        };

        const startLoop = () => {
            if (running.current) return;
            running.current = true;
            lastTime.current = undefined;
            raf.current = requestAnimationFrame(tick);
        };

        const place = (clientX: number, clientY: number, snap: boolean) => {
            target.current = { x: clientX, y: clientY };
            if (snap) {
                pos.current = { x: clientX, y: clientY, vx: 0, vy: 0 };
            }
        };

        const onEnter = (event: MouseEvent) => {
            parent.style.cursor = "none";
            place(event.clientX, event.clientY, true);
            setVisible(true);
            stopLoop();
            startLoop();
        };
        const onMove = (event: MouseEvent) => {
            place(event.clientX, event.clientY, false);
            startLoop();
        };
        const onLeave = () => {
            parent.style.cursor = prevCursor;
            setVisible(false);
            stopLoop();
        };

        parent.addEventListener("mouseenter", onEnter);
        parent.addEventListener("mousemove", onMove);
        parent.addEventListener("mouseleave", onLeave);

        return () => {
            stopLoop();
            parent.removeEventListener("mouseenter", onEnter);
            parent.removeEventListener("mousemove", onMove);
            parent.removeEventListener("mouseleave", onLeave);
            parent.style.cursor = prevCursor;
        };
    }, [enabled, stiffness, damping, variant]);

    const src = imageSrc ?? (variant === "plus" ? PLUS_SRC : CURSOR_TILE_SRC);

    return (
        <>
            <span ref={anchorRef} className="at-cursor-anchor" aria-hidden />
            {visible && enabled && ReactDOM.createPortal(
                <div
                    ref={cursorRef}
                    className={cn(
                        "at-cursor-follow",
                        variant === "plus" && "at-cursor-follow--plus",
                        className
                    )}
                    aria-hidden
                >
                    <img src={src} alt={imageAlt} className="at-cursor-follow__img" draggable={false} />
                    {label && <span className="at-cursor-follow__label">{label}</span>}
                </div>,
                document.body
            )}
        </>
    );
}
