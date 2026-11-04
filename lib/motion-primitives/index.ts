/**
 * Motion-primitives adapters for Activity Tracker (Equicord).
 * Prefer curated, meaning-tied FX over blanket entrance spam.
 *
 * Docs: https://motion-primitives.com/docs
 */

export { Accordion } from "./accordion";
export type { AccordionProps } from "./accordion";

export { AnimatedGroup } from "./animated-group";
export type { AnimatedGroupPreset, AnimatedGroupProps } from "./animated-group";

export { BorderTrail, statusTrailColor } from "./border-trail";
export type { BorderTrailProps } from "./border-trail";

export { CarouselPanel } from "./carousel-panel";
export type { CarouselPanelProps } from "./carousel-panel";

export { CursorSpring } from "./cursor-spring";
export type { CursorSpringProps } from "./cursor-spring";

export { CursorFollow, CURSOR_TILE_SRC } from "./cursor-follow";
export type { CursorFollowProps } from "./cursor-follow";

export { AnimatedTabs } from "./animated-tabs";
export type { AnimatedTabsProps } from "./animated-tabs";

export {
    MorphingDialog,
    MorphingDialogTrigger,
    MorphingDialogContainer,
    MorphingDialogContent,
    useMorphingDialog,
} from "./morphing-dialog";

export { GlowEffect } from "./glow-effect";
export type { GlowEffectProps } from "./glow-effect";

export { GlowShell } from "./glow-shell";
export type { GlowShellProps } from "./glow-shell";

export { SegmentedControl } from "./segmented-control";
export type { SegmentedControlProps } from "./segmented-control";

export { Spotlight, SpotlightBorder } from "./spotlight";
export type { SpotlightProps } from "./spotlight";

export { TextShimmer } from "./text-shimmer";
export type { TextShimmerProps } from "./text-shimmer";

// Kept for optional reuse; prefer not wiring these everywhere.
export { AnimatedNumber } from "./animated-number";
export { FadeIn } from "./fade-in";
export { TextEffect } from "./text-effect";
export { TextMorph } from "./text-morph";
export { TransitionPanel } from "./transition-panel";

export { cn, EASE_IN_OUT, EASE_OUT, prefersReducedMotion } from "./utils";
