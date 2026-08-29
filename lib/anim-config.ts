/**
 * Resolve effective UI animation flags (plugin master + optional per-user override).
 */
import { settings, type AnimContinuousMode } from "../settings";
import { getUserConfig } from "../store";
import { prefersReducedMotion } from "./motion-primitives/utils";

export type EffectiveAnimConfig = {
    enabled: boolean;
    lists: boolean;
    filters: boolean;
    statusFx: boolean;
    profileSpotlight: boolean;
    continuousMode: AnimContinuousMode;
    reducedMotion: boolean;
};

function pluginBase(): Omit<EffectiveAnimConfig, "reducedMotion"> {
    const s = settings.store;
    const master = s.enableAnimations !== false;
    return {
        enabled: master,
        lists: master && s.animLists !== false,
        filters: master && s.animFilters !== false,
        statusFx: master && s.animStatusFx !== false,
        profileSpotlight: master && s.animProfileSpotlight !== false,
        continuousMode: (s.animContinuousMode as AnimContinuousMode) || "subtle",
    };
}

/**
 * @param userId When viewing a single tracked user, apply their animOverride.
 *               Combined / all-users mode → plugin settings only.
 */
export function getEffectiveAnimConfig(userId?: string | null): EffectiveAnimConfig {
    const reduced = prefersReducedMotion();
    const base = pluginBase();

    if (reduced) {
        return {
            enabled: false,
            lists: false,
            filters: false,
            statusFx: false,
            profileSpotlight: false,
            continuousMode: "hover",
            reducedMotion: true,
        };
    }

    if (!userId) {
        return { ...base, reducedMotion: false };
    }

    const cfg = getUserConfig(userId);
    const override = cfg.animOverride ?? "inherit";

    if (override === "off" || !base.enabled) {
        return {
            enabled: false,
            lists: false,
            filters: false,
            statusFx: false,
            profileSpotlight: false,
            continuousMode: base.continuousMode,
            reducedMotion: false,
        };
    }

    if (override === "custom") {
        return {
            enabled: true,
            lists: cfg.animLists !== false,
            filters: cfg.animFilters !== false,
            statusFx: cfg.animStatusFx !== false,
            profileSpotlight: cfg.animProfileSpotlight !== false,
            continuousMode: base.continuousMode,
            reducedMotion: false,
        };
    }

    return { ...base, reducedMotion: false };
}
