/**
 * Morphing Dialog — the trigger grows into a focused panel and shrinks back
 * when the user clicks outside or presses Escape.
 * Equicord-safe adaptation (no motion/react). Measures content and animates the shell.
 * @see https://motion-primitives.com/docs/morphing-dialog
 */
import { proxyLazyWebpack } from "@webpack";
import { React, ReactDOM, useCallback, useEffect, useLayoutEffect, useRef, useState } from "@webpack/common";
import { animate, type AnimationPlaybackControls } from "motion";

import { cn, EASE_IN_OUT, EASE_OUT, prefersReducedMotion } from "./utils";

type MorphingDialogContextValue = {
    open: boolean;
    setOpen: (next: boolean) => void;
    triggerRef: React.MutableRefObject<HTMLElement | null>;
    id: string;
};

// React is assigned later, inside waitFor. Calling createContext while this
// file evaluates throws and aborts the whole plugin bundle, so Settings and
// the userplugins panel never register. Defer until first use, same as
// Equicord's own context proxies.
const MorphingDialogContext = proxyLazyWebpack(() =>
    React.createContext<MorphingDialogContextValue | null>(null)
);

function useMorphingDialog() {
    const ctx = React.useContext(MorphingDialogContext);
    if (!ctx) throw new Error("Morphing dialog parts must render inside MorphingDialog");
    return ctx;
}

export function MorphingDialog({ children }: { children: React.ReactNode }) {
    const [open, setOpen] = useState(false);
    const triggerRef = useRef<HTMLElement | null>(null);
    const id = useRef(`at-morph-${Math.random().toString(36).slice(2, 9)}`).current;
    const value = React.useMemo(
        () => ({ open, setOpen, triggerRef, id }),
        [open, id]
    );

    return (
        <MorphingDialogContext.Provider value={value}>
            {children}
        </MorphingDialogContext.Provider>
    );
}

export function MorphingDialogTrigger({
    children,
    className,
    style,
}: {
    children: React.ReactNode;
    className?: string;
    style?: Record<string, any>;
}) {
    const { open, setOpen, triggerRef, id } = useMorphingDialog();

    const toggle = (event: React.MouseEvent | React.KeyboardEvent) => {
        event.stopPropagation();
        setOpen(!open);
    };

    return (
        <div
            ref={triggerRef as any}
            className={cn("at-morph-trigger", className)}
            style={style}
            role="button"
            tabIndex={0}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls={`at-morph-dialog-${id}`}
            onClick={toggle}
            onKeyDown={event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    toggle(event);
                }
            }}
        >
            {children}
        </div>
    );
}

function viewportBox(trigger: HTMLElement) {
    const from = trigger.getBoundingClientRect();
    return {
        left: from.left,
        top: from.top,
        width: Math.max(from.width, 8),
        height: Math.max(from.height, 8),
    };
}

/** Border-box size of the content. Measuring inside a too-small shell (or
 *  forgetting the border) leaves the panel a few pixels short, and both
 *  scrollbars appear. */
function measureShell(shell: HTMLElement, body: HTMLElement) {
    const prevW = shell.style.width;
    const prevH = shell.style.height;
    const prevO = shell.style.overflow;
    body.style.overflow = "visible";
    body.style.maxHeight = "none";
    body.style.maxWidth = "none";
    shell.style.overflow = "visible";
    shell.style.width = "max-content";
    shell.style.height = "max-content";
    const rect = shell.getBoundingClientRect();
    const cs = getComputedStyle(shell);
    const borderY = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
    shell.style.width = prevW;
    shell.style.height = prevH;
    shell.style.overflow = prevO;

    const maxW = Math.min(980, window.innerWidth - 48);
    const maxH = window.innerHeight - 48;
    const naturalW = Math.ceil(rect.width);
    const naturalH = Math.ceil(rect.height);
    const wantW = Math.min(maxW, naturalW);
    const wantH = Math.min(maxH, naturalH);
    // Only when the content is taller than the screen. The bar stays hidden.
    if (naturalH > maxH || naturalW > maxW) {
        body.style.overflow = "auto";
        body.style.maxHeight = `${Math.max(48, wantH - borderY)}px`;
        body.style.maxWidth = `${wantW}px`;
    } else {
        body.style.overflow = "visible";
        body.style.maxHeight = "";
        body.style.maxWidth = "";
    }
    return {
        left: `${Math.max(16, (window.innerWidth - wantW) / 2)}px`,
        top: `${Math.max(16, (window.innerHeight - wantH) / 2)}px`,
        width: `${wantW}px`,
        height: `${wantH}px`,
    };
}

export function MorphingDialogContainer({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    const { open, setOpen, triggerRef, id } = useMorphingDialog();
    const [present, setPresent] = useState(false);
    const shellRef = useRef<HTMLDivElement | null>(null);
    const bodyRef = useRef<HTMLDivElement | null>(null);
    const animRef = useRef<AnimationPlaybackControls | null>(null);
    const reduced = prefersReducedMotion();

    useEffect(() => {
        if (open) setPresent(true);
    }, [open]);

    const fit = useCallback((shell: HTMLDivElement, body: HTMLElement, animateMove: boolean) => {
        const next = measureShell(shell, body);
        shell.style.overflow = "hidden";
        if (!animateMove || reduced) {
            shell.style.left = next.left;
            shell.style.top = next.top;
            shell.style.width = next.width;
            shell.style.height = next.height;
            return;
        }
        animRef.current?.stop();
        animRef.current = animate(shell, next as any, { duration: 0.28, ease: EASE_OUT });
    }, [reduced]);

    useLayoutEffect(() => {
        if (!present) return;
        const shell = shellRef.current;
        const body = bodyRef.current;
        const trigger = triggerRef.current;
        if (!shell || !body || !trigger) return;

        let cancelled = false;

        if (open) {
            const from = viewportBox(trigger);
            trigger.style.visibility = "hidden";
            shell.style.left = `${from.left}px`;
            shell.style.top = `${from.top}px`;
            shell.style.width = `${from.width}px`;
            shell.style.height = `${from.height}px`;
            shell.style.visibility = "visible";
            shell.style.overflow = "hidden";
            body.style.opacity = "0";

            const next = measureShell(shell, body);

            animRef.current?.stop();
            const opening = animate(
                shell,
                next as any,
                { duration: reduced ? 0.01 : 0.42, ease: EASE_OUT }
            );
            animRef.current = opening;
            animate(body, { opacity: 1 }, { duration: reduced ? 0.01 : 0.26, delay: reduced ? 0 : 0.06 });

            let settled = reduced;
            let refits = 0;
            opening.finished.then(() => {
                if (cancelled) return;
                settled = true;
                shell.style.overflow = "hidden";
            }).catch(() => { /* stopped */ });

            const ro = new ResizeObserver(() => {
                if (!settled || cancelled || refits > 4 || !shellRef.current || !bodyRef.current) return;
                const dw = Math.abs(bodyRef.current.scrollWidth - shellRef.current.clientWidth);
                const dh = Math.abs(bodyRef.current.scrollHeight - shellRef.current.clientHeight);
                if (dw > 16 || dh > 16) {
                    refits += 1;
                    fit(shellRef.current, bodyRef.current, true);
                }
            });
            ro.observe(body);

            return () => {
                cancelled = true;
                ro.disconnect();
                animRef.current?.stop();
            };
        }

        const back = viewportBox(trigger);
        shell.style.overflow = "hidden";
        animate(body, { opacity: 0 }, { duration: reduced ? 0.01 : 0.12 });
        animRef.current?.stop();
        const closing = animate(
            shell,
            {
                left: `${back.left}px`,
                top: `${back.top}px`,
                width: `${back.width}px`,
                height: `${back.height}px`,
            } as any,
            { duration: reduced ? 0.01 : 0.32, ease: EASE_IN_OUT }
        );
        animRef.current = closing;
        closing.finished.then(() => {
            if (cancelled) return;
            trigger.style.visibility = "";
            setPresent(false);
        }).catch(() => { /* stopped */ });

        return () => {
            cancelled = true;
            closing.stop();
        };
    }, [open, present, reduced, fit, triggerRef]);

    useEffect(() => {
        if (!present) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [present, setOpen]);

    useEffect(() => () => {
        if (triggerRef.current) triggerRef.current.style.visibility = "";
    }, [triggerRef]);

    if (!present) return null;

    return ReactDOM.createPortal(
        <div className="at-morph-layer">
            <div
                className="at-morph-backdrop"
                onMouseDown={() => setOpen(false)}
            />
            <div
                ref={shellRef}
                id={`at-morph-dialog-${id}`}
                className={cn("at-morph-shell", className)}
                role="dialog"
                aria-modal="true"
                onMouseDown={event => event.stopPropagation()}
            >
                <button
                    type="button"
                    className="at-morph-close"
                    aria-label="Close"
                    onClick={() => setOpen(false)}
                >
                    ×
                </button>
                <div ref={bodyRef} className="at-morph-dialog__body">
                    {children}
                </div>
            </div>
        </div>,
        document.body
    );
}

export function MorphingDialogContent({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return <div className={cn("at-morph-dialog", className)}>{children}</div>;
}

export { useMorphingDialog };
