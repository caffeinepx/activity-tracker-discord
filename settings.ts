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
        description: "Comma-separated user IDs to track"
    },
    historyRetentionDays: {
        default: DEFAULT_HISTORY_RETENTION_DAYS,
        type: OptionType.NUMBER,
        description: "Days of history to keep (0 keeps everything)"
    },
    screenshotRedactMode: {
        default: "redact" as ScreenshotRedactMode,
        type: OptionType.SELECT,
        description: "How identities are hidden in screenshot mode",
        options: [
            { label: "Redact (default avatar + @user)", value: "redact", default: true },
            { label: "Blur", value: "blur" },
            { label: "Black out", value: "blackout" },
        ]
    },
    uiMode: {
        default: "customThemed" as UiMode,
        type: OptionType.SELECT,
        description: "Visual style for the history and settings windows",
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
        description: "Show the Activity History button in the channel toolbar"
    },
    toolbarOnlyTrackedUsers: {
        default: false,
        type: OptionType.BOOLEAN,
        description: "Only show the toolbar button in DMs with tracked users"
    },
    debug: {
        default: false,
        type: OptionType.BOOLEAN,
        description: "Enable debug logging"
    },
    enableAnimations: {
        default: true,
        type: OptionType.BOOLEAN,
        description: "Enable UI animations"
    },
    animLists: {
        default: true,
        type: OptionType.BOOLEAN,
        description: "Animate list entrances and panel transitions"
    },
    animFilters: {
        default: true,
        type: OptionType.BOOLEAN,
        description: "Animate the platform filter and tab highlights"
    },
    animStatusFx: {
        default: true,
        type: OptionType.BOOLEAN,
        description: "Status effects on ongoing chips and flagged entries"
    },
    animProfileSpotlight: {
        default: true,
        type: OptionType.BOOLEAN,
        description: "Spotlight effect on profile change previews"
    },
    animContinuousMode: {
        default: "subtle" as AnimContinuousMode,
        type: OptionType.SELECT,
        description: "When continuous effects (trail, shimmer, glow) are active",
        options: [
            { label: "Subtle (pauses off-screen)", value: "subtle", default: true },
            { label: "Always", value: "always" },
            { label: "On hover", value: "hover" },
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

