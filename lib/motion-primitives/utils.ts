/** Shared helpers for motion-primitives adapters (Equicord-safe, no Tailwind). */

export function cn(...parts: Array<string | false | null | undefined>): string {
    return parts.filter(Boolean).join(" ");
}

export function prefersReducedMotion(): boolean {
    try {
        return typeof matchMedia === "function"
            && matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
        return false;
    }
}

/** Smooth ease used across the Activity Tracker UI. */
export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_IN_OUT: [number, number, number, number] = [0.4, 0, 0.2, 1];
