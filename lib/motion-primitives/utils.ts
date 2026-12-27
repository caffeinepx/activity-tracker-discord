/** Shared helpers for motion-primitives adapters (Equicord-safe, no Tailwind). */

export function cn(...parts: Array<string | false | null | undefined>): string {
    return parts.filter(Boolean).join(" ");
}

// matchMedia allocates a new MediaQueryList per call, and prefersReducedMotion
// is called from render paths of every animated instance. The cached list's
// `matches` property stays live, so one query serves the whole session.
let reducedMotionQuery: MediaQueryList | null | undefined;

export function prefersReducedMotion(): boolean {
    if (reducedMotionQuery === undefined) {
        try {
            reducedMotionQuery = typeof matchMedia === "function"
                ? matchMedia("(prefers-reduced-motion: reduce)")
                : null;
        } catch {
            reducedMotionQuery = null;
        }
    }
    return !!reducedMotionQuery?.matches;
}

/**
 * Shared IntersectionObserver for pause-when-off-screen effects.
 * One observer serves every chip/trail/shimmer instead of one per instance.
 */
type InViewCallback = (visible: boolean) => void;
let sharedInViewObserver: IntersectionObserver | null = null;
const inViewCallbacks = new Map<Element, InViewCallback>();

export function observeInView(el: Element, cb: InViewCallback): () => void {
    if (typeof IntersectionObserver === "undefined") {
        cb(true);
        return () => { /* nothing to clean up */ };
    }
    if (!sharedInViewObserver) {
        sharedInViewObserver = new IntersectionObserver(entries => {
            for (const entry of entries) {
                inViewCallbacks.get(entry.target)?.(entry.isIntersecting);
            }
        }, { threshold: 0.15 });
    }
    inViewCallbacks.set(el, cb);
    sharedInViewObserver.observe(el);
    return () => {
        inViewCallbacks.delete(el);
        sharedInViewObserver?.unobserve(el);
    };
}

/** Smooth ease used across the Activity Tracker UI. */
export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_IN_OUT: [number, number, number, number] = [0.4, 0, 0.2, 1];
