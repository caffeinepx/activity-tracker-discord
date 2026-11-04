


import { definePluginSettings } from "@api/Settings";
import { OptionType } from "@utils/types";

export const DEFAULT_HISTORY_RETENTION_DAYS = 14;
export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type ScreenshotRedactMode = "redact" | "blur" | "blackout";

/**
 * UI presentation mode:
 * - customThemed: Island UI, colors follow Discord/client theme (default)
 * - native: Flat Discord-native modal (no custom islands/mica)
 *
 * Legacy "custom" (plugin palette) is migrated to customThemed.
 */
export type UiMode = "customThemed" | "native";

/** How continuous FX (trail / shimmer / glow) run while History is open. */
export type AnimContinuousMode = "subtle" | "always" | "hover";

export const settings = definePluginSettings({
    whitelistedIds: {
        default: "",
        type: OptionType.STRING,
        description: "Whitelisted user IDs to stalk"
    },
    historyRetentionDays: {
        default: DEFAULT_HISTORY_RETENTION_DAYS,
        type: OptionType.NUMBER,
        description: "How many days of presence history to retain (0 to keep everything)"
    },
    screenshotRedactMode: {
        default: "redact" as ScreenshotRedactMode,
        type: OptionType.SELECT,
        description: "How identities are hidden when Screenshot Mode is on in Activity History",
        options: [
            { label: "Redact (default avatar + @user)", value: "redact", default: true },
            { label: "Blur", value: "blur" },
            { label: "Black out", value: "blackout" },
        ]
    },
    uiMode: {
        default: "customThemed" as UiMode,
        type: OptionType.SELECT,
        description: "History / settings UI style",
        options: [
            {
                label: "Custom UI + theme colors",
                value: "customThemed",
                default: true,
            },
            {
                label: "Full theme compatibility (Discord-native UI)",
                value: "native",
            },
        ]
    },
    showToolbarIcon: {
        default: true,
        type: OptionType.BOOLEAN,
        description: "Show Activity History eye button in the channel toolbar (next to call / pin / etc.)"
    },
    toolbarOnlyTrackedUsers: {
        default: false,
        type: OptionType.BOOLEAN,
        description: "Only show the toolbar button in DMs with tracked users (otherwise show on all channels)"
    },
    debug: {
        default: false,
        type: OptionType.BOOLEAN,
        description: "Enable debug logging"
    },
    enableAnimations: {
        default: true,
        type: OptionType.BOOLEAN,
        description: "Master switch for Activity Tracker UI animations"
    },
    animLists: {
        default: true,
        type: OptionType.BOOLEAN,
        description: "Animate log list entrance and section/day panel swaps"
    },
    animFilters: {
        default: true,
        type: OptionType.BOOLEAN,
        description: "Sliding pill on platform filters and insights tabs"
    },
    animStatusFx: {
        default: true,
        type: OptionType.BOOLEAN,
        description: "Ongoing chip border trail / shimmer and potentially-invisible glow"
    },
    animProfileSpotlight: {
        default: true,
        type: OptionType.BOOLEAN,
        description: "Spotlight border on profile change before/after preview"
    },
    animContinuousMode: {
        default: "subtle" as AnimContinuousMode,
        type: OptionType.SELECT,
        description: "How continuous effects (trail, shimmer, glow) run",
        options: [
            { label: "Subtle — slow, pause when off-screen (recommended)", value: "subtle", default: true },
            { label: "Always — run while History is open", value: "always" },
            { label: "Hover — only while hovering the row / chip / card", value: "hover" },
        ]
    }
});

export function getScreenshotRedactMode(): ScreenshotRedactMode {
    const mode = settings.store.screenshotRedactMode as ScreenshotRedactMode;
    // Migrate removed "pixelate" option
    if (mode === "blur" || mode === "blackout" || mode === "redact") return mode;
    return "redact";
}

// Memoized whitelist parse — the raw CSV is re-read on every presence emit,
// so cache the parsed forms until the setting string actually changes.
let whitelistCacheRaw: string | null = null;
let whitelistCacheIds: string[] = [];
let whitelistCacheSet: Set<string> = new Set();

function refreshWhitelistCache() {
    const raw = settings.store.whitelistedIds ?? "";
    if (raw === whitelistCacheRaw) return;
    whitelistCacheRaw = raw;
    whitelistCacheIds = raw ? raw.split(",").map(s => s.trim()).filter(Boolean) : [];
    whitelistCacheSet = new Set(whitelistCacheIds);
}

export function getWhitelistedIds(): string[] {
    refreshWhitelistCache();
    return whitelistCacheIds;
}

export function getWhitelistedIdSet(): Set<string> {
    refreshWhitelistCache();
    return whitelistCacheSet;
}

export function getRetentionDays() {
    const value = settings.store.historyRetentionDays;
    if (Number.isNaN(value)) return DEFAULT_HISTORY_RETENTION_DAYS;
    return Math.max(0, value);
}

export function getRetentionCutoffMs() {
    const days = getRetentionDays();
    if (!days) return 0;
    return Date.now() - days * MS_PER_DAY;
}

export function isDebugEnabled() {
    return settings.store.debug;
}

export function getUiMode(): UiMode {
    const mode = settings.store.uiMode as string;
    if (mode === "native") return "native";
    // Migrate removed "custom" (plugin palette) → customThemed
    if (mode === "custom") {
        try { settings.store.uiMode = "customThemed"; } catch { /* ignore */ }
    }
    return "customThemed";
}

/** CSS class applied to history/settings modal roots */
export function getUiModeClass(mode?: UiMode): string {
    switch (mode ?? getUiMode()) {
        case "native":
            return "stalker-ui-native";
        case "customThemed":
        default:
            return "stalker-ui-custom-themed";
    }
}

