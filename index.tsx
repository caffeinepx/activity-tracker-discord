



import "./styles.css";
import "./styles-ui-modes.css";

import { addContextMenuPatch, NavContextMenuPatchCallback, removeContextMenuPatch } from "@api/ContextMenu";
import { ChannelToolbarButton } from "@api/HeaderBar";
import { showNotification } from "@api/Notifications";
import ErrorBoundary from "@components/ErrorBoundary";
import { fetchUserProfile } from "@utils/discord";
import definePlugin from "@utils/types";
import { findComponentByCodeLazy } from "@webpack";
import { ChannelStore, GuildStore, Menu, PresenceStore, SelectedChannelStore, useEffect, UserProfileStore, UserStore, useState, useStateFromStores } from "@webpack/common";

import { CtxHistoryIcon, EyeIcon, EyeOffIcon, EyeUserIcon, HistoryIcon, openPresenceHistoryModal, PlatformPresenceRow, StalkerIcon } from "./components";
import { getWhitelistedIds, getWhitelistedIdSet, settings } from "./settings";
import {
    addPresenceLog,
    archiveProfileAssets,
    captureCustomStatusEmoji,
    captureProfileSnapshot,
    customStatusEmojiFingerprint,
    detectProfileChanges,
    extractMutualsFromProfilePayload,
    getProfileChangeLabel,
    queueProfileChangeLog,
    getUserConfig,
    lastKnownActivities,
    lastKnownActivitySnapshots,
    lastKnownCustomStatusFingerprints,
    lastKnownStatuses,
    lastKnownUsers,
    lastOfflineTimestamps,
    lastOnlineTimestamps,
    loadLastOfflineTimestamps,
    loadPresenceLogs,
    loadProfileSnapshots,
    loadUserConfigs,
    mergeProfileSnapshots,
    persistLastOfflineTimestamp,
    persistProfileSnapshot,
    presenceLogs,
    pendingActivityLogs,
    recentCurrentUserMessages,
    removeProfileSnapshot,
    resetTrackerRuntimeState,
    typingCooldowns,
    activeDeviceTimings,
    lastKnownClientStatuses,
    mobileOnlineCandidates,
    updateDeviceTimings
} from "./store";
import { ProfileSnapshot } from "./types";
import type { PlatformDuration, PlatformStatusChange } from "./types";
import {
    addToWhitelist,
    activitiesSnapshotsEqual,
    diffClientStatuses,
    extractProfileCosmetics,
    formatActivitySummary,
    getActivitySnapshots,
    getDurationLabel,
    isInWhitelist,
    isPotentiallyInvisibleTransition,
    logger,
    removeFromWhitelist,
    resolveTrackedBannerColor,
    summarizeClientStatus,
    updateMobileOnlineCandidate
} from "./utils";

/** DM type in Discord channel records (1:1 private message). */
const CHANNEL_TYPE_DM = 1;

/**
 * If the current channel is a 1:1 DM with a tracked user, return their id.
 * Otherwise null (guild channels, group DMs, untracked DMs → combined history).
 */
function getTrackedDmUserId(): string | null {
    try {
        const channelId = SelectedChannelStore.getChannelId?.();
        if (!channelId) return null;
        const channel = ChannelStore.getChannel(channelId);
        if (!channel || channel.type !== CHANNEL_TYPE_DM) return null;
        const recipientId = channel.recipients?.[0] ?? channel.recipientId ?? null;
        if (!recipientId || recipientId === UserStore.getCurrentUser()?.id) return null;
        return isInWhitelist(recipientId) ? recipientId : null;
    } catch {
        return null;
    }
}

/** Toolbar variant — keeps Discord's icon class + token-aligned styling */
function ToolbarEyeIcon(props: any) {
    const className = [props.className, "stalker-toolbar-eye"].filter(Boolean).join(" ");
    return <EyeIcon {...props} className={className} color={props.color ?? "currentColor"} />;
}

/** Per-user toolbar icon (tracked DM) — design differs from global eye */
function ToolbarEyeUserIcon(props: any) {
    const className = [props.className, "stalker-toolbar-eye"].filter(Boolean).join(" ");
    return <EyeUserIcon {...props} className={className} color={props.color ?? "currentColor"} />;
}

const OpenHistoryToolbarButton = ErrorBoundary.wrap(() => {
    const { showToolbarIcon, toolbarOnlyTrackedUsers, whitelistedIds } = settings.use([
        "showToolbarIcon",
        "toolbarOnlyTrackedUsers",
        "whitelistedIds",
    ]);

    // Re-render when switching channels so icon / target stay in sync.
    // whitelistedIds from settings.use also re-renders after track/untrack.
    const trackedUserId = useStateFromStores(
        [SelectedChannelStore, ChannelStore],
        () => getTrackedDmUserId()
    );
    void whitelistedIds;

    if (!showToolbarIcon) return null;
    if (toolbarOnlyTrackedUsers && !trackedUserId) return null;

    const isUserScoped = !!trackedUserId;
    const user = isUserScoped ? UserStore.getUser(trackedUserId!) : null;
    const displayName =
        (user as any)?.globalName
        || (user as any)?.global_name
        || user?.username
        || "user";
    const tooltip = isUserScoped
        ? `Presence History — ${displayName}`
        : "Activity History";

    return (
        <ChannelToolbarButton
            icon={isUserScoped ? ToolbarEyeUserIcon : ToolbarEyeIcon}
            tooltip={tooltip}
            aria-label={tooltip}
            onClick={() => openPresenceHistoryModal(trackedUserId ?? undefined)}
        />
    );
}, { noop: true });

function getClientStatusSnapshot(userId: string) {
    const stateStatuses = (PresenceStore as any)?.getState?.()?.clientStatuses?.[userId];
    const direct = (PresenceStore as any)?.getClientStatuses?.(userId);
    return { ...(stateStatuses ?? {}), ...(direct ?? {}) };
}

function isOnlineStatus(status: string | null | undefined): boolean {
    return !!status && !["offline", "invisible"].includes(status.toLowerCase());
}

/** Per-user throttle for USER_UPDATE-triggered profile fetches (bio backfill). */
const profileFetchTimestamps = new Map<string, number>();
const PROFILE_FETCH_THROTTLE_MS = 10 * 60_000;

/** One comparable string for a type-4 (custom status) activity: text + emoji. */
function customStatusFingerprintOf(activity: any): string {
    if (!activity) return "";
    return `${activity.state ?? ""}|${customStatusEmojiFingerprint(captureCustomStatusEmoji(activity))}`;
}

/** Key-order-insensitive equality for client-status maps (desktop/mobile/web/...). */
function clientStatusesEqual(a: Record<string, string>, b: Record<string, string>): boolean {
    const aKeys = Object.keys(a);
    if (aKeys.length !== Object.keys(b).length) return false;
    for (const key of aKeys) {
        if (a[key] !== b[key]) return false;
    }
    return true;
}

/** Seed all last-known state for one user without logging a transition. */
function primePresenceState(userId: string) {
    const currentStatus = PresenceStore.getStatus(userId) ?? null;
    const currentActivities = PresenceStore.getActivities(userId) || [];
    const clientSnap = getClientStatusSnapshot(userId);
    lastKnownStatuses.set(userId, currentStatus);
    lastKnownActivities.set(userId, currentActivities);
    lastKnownActivitySnapshots.set(userId, getActivitySnapshots(currentActivities));
    lastKnownCustomStatusFingerprints.set(userId, customStatusFingerprintOf(currentActivities.find(a => a?.type === 4)));
    lastKnownClientStatuses.set(userId, clientSnap);

    if (isOnlineStatus(currentStatus)) {
        lastOnlineTimestamps.set(userId, Date.now());
    } else if (!lastOfflineTimestamps.has(userId)) {
        persistLastOfflineTimestamp(userId, Date.now());
    }

    // Seed invisible heuristic: pure online on mobile
    if ((currentStatus ?? "").toLowerCase() === "online" && (clientSnap.mobile ?? "").toLowerCase() === "online") {
        mobileOnlineCandidates.set(userId, true);
    } else {
        mobileOnlineCandidates.delete(userId);
    }
}

/**
 * Custom status changed → capture a fresh profile snapshot and queue a profile
 * log if it differs. Runs outside the presence listener's sync path; all
 * change-detection caches are already updated when this fires.
 */
function handleCustomStatusProfileChange(userId: string, currentStatus: string | null | undefined, currentActivities: any[]) {
    try {
        if (!isOnlineStatus(currentStatus)) return;
        const user = UserStore.getUser(userId);
        if (!user) return;
        const prev = lastKnownUsers.get(userId);
        if (!prev) return;

        const currentSnapshot = captureProfileSnapshot(user, UserProfileStore, currentActivities);
        const mergedSnapshot = mergeProfileSnapshots(prev, currentSnapshot);
        const changes = detectProfileChanges(prev, mergedSnapshot);
        if (!changes.length) return;

        void persistProfileSnapshot(userId, mergedSnapshot);

        const userConfig = getUserConfig(userId);
        if (userConfig.logProfileChanges) {
            queueProfileChangeLog({
                userId,
                username: user.username,
                discriminator: user.discriminator,
                before: prev,
                after: mergedSnapshot,
                changes,
            });
        }
    } catch (e) {
        logger.error("Custom status profile capture failed", e);
    }
}

/**
 * Cached per-user log lookups for the profile overview card.
 * The card re-renders every second; this keeps each tick O(1) —
 * the filter/find work only re-runs when the log array itself changes.
 */
type OverviewLogInfo = {
    userLogs: typeof presenceLogs;
    lastOnlineLog?: (typeof presenceLogs)[number];
    lastOfflineLog?: (typeof presenceLogs)[number];
};
let overviewCacheSource: typeof presenceLogs | null = null;
const overviewCache = new Map<string, OverviewLogInfo>();

function getOverviewLogInfo(userId: string): OverviewLogInfo {
    if (overviewCacheSource !== presenceLogs) {
        overviewCache.clear();
        overviewCacheSource = presenceLogs;
    }
    let info = overviewCache.get(userId);
    if (!info) {
        const userLogs = presenceLogs.filter(log => log.userId === userId);
        info = {
            userLogs,
            lastOnlineLog: userLogs.find(log => isOnlineStatus(log.currentStatus) && !isOnlineStatus(log.previousStatus ?? null)),
            lastOfflineLog: userLogs.find(log => !isOnlineStatus(log.currentStatus) && isOnlineStatus(log.previousStatus ?? null)),
        };
        overviewCache.set(userId, info);
    }
    return info;
}

async function stalkUser(id: string) {
    addToWhitelist(id);
    try {
        const u = UserStore.getUser(id);
        if (u) {
            logger.info(`Tracking user ${u.username}, fetching profile...`);
            const userProfile = await fetchUserProfile(id);
            await new Promise(resolve => setTimeout(resolve, 800));

            if (userProfile && !lastKnownUsers.has(id)) {
                const avatar = u.avatar ?? null;
                const banner = userProfile.banner ?? u.banner ?? null;
                const currentActivities = PresenceStore.getActivities(id) || [];
                const customStatusActivity = currentActivities.find(a => a?.type === 4);
                const customStatus = customStatusActivity?.state ?? null;
                const cosmetics = extractProfileCosmetics(u, userProfile);

                const currentSnapshot: ProfileSnapshot = {
                    username: u.username,
                    avatar,
                    discriminator: u.discriminator,
                    global_name: (u as any).global_name ?? (u as any).globalName ?? null,
                    bio: userProfile.bio ?? null,
                    banner,
                    banner_color: resolveTrackedBannerColor(u, userProfile, cosmetics.theme_colors),
                    avatarDecoration: cosmetics.avatarDecoration,
                    avatarDecorationData: cosmetics.avatarDecorationData,
                    customStatus,
                    customStatusEmoji: captureCustomStatusEmoji(customStatusActivity),
                    pronouns: (userProfile as any).pronouns ?? null,
                    theme_colors: cosmetics.theme_colors,
                    nameplate: cosmetics.nameplate,
                    nameplateData: cosmetics.nameplateData,
                    profileEffect: cosmetics.profileEffect,
                    profileEffectData: cosmetics.profileEffectData,
                };
                await persistProfileSnapshot(id, currentSnapshot);
                // Seed local avatar/banner/effect archive while CDN still has them
                void archiveProfileAssets(id, currentSnapshot);
                logger.info(`Profile fetched for ${u.username}, baseline established (cosmetics: deco=${!!cosmetics.avatarDecoration} nameplate=${!!cosmetics.nameplate})`);
            }
        }
    } catch (e) {
        logger.error("Failed to fetch profile for stalked user", e);
    }
}

function unStalkUser(id: string) {
    removeFromWhitelist(id);
    // Persist the snapshot removal — untracking must survive reloads
    void removeProfileSnapshot(id);
    lastKnownStatuses.delete(id);
    lastKnownActivities.delete(id);
    lastKnownActivitySnapshots.delete(id);
    lastKnownCustomStatusFingerprints.delete(id);
    lastKnownClientStatuses.delete(id);
    activeDeviceTimings.delete(id);
    mobileOnlineCandidates.delete(id);
}

const Section = findComponentByCodeLazy("headingVariant:", ".section", ".header");

export default definePlugin({
    name: "Activity Tracker",
    description: "Advanced user presence and activity monitoring plugin that logs presence changes, profile updates, and status updates. Track when users change their status, monitor profile edits, view historical activity trends, and receive customizable notifications for selected users.",
    authors: [{ id: 1217564834825109604n, name: "Scarlett 🎀" }],
    dependencies: ["HeaderBarAPI"],
    settings,
    headerBarButton: {
        icon: ToolbarEyeIcon,
        location: "channeltoolbar" as const,
        priority: 10,
        render: () => <OpenHistoryToolbarButton />
    },
    patches: [
        {
            find: ".connections,userId:",
            replacement: {
                match: /#{intl::USER_PROFILE_MEMBER_SINCE}\),.{0,100}userId:(\i\.id),.{0,100}}\)}\),/,
                replace: "$&,$self.StalkerOverviewComponent({userId:$1})"
            }
        },
        {
            find: ".MODAL_V2,onClose:",
            replacement: {
                match: /#{intl::USER_PROFILE_MEMBER_SINCE}\),.{0,100}userId:(\i\.id),.{0,100}}\)}\),/,
                replace: "$&,$self.StalkerOverviewComponent({userId:$1})"
            }
        },
        {
            find: 'section:"MUTUAL_FRIENDS"',
            replacement: {
                match: /\i\|\|\i(?=\?\(0,\i\.jsxs?\)\(\i\.\i\.Overlay,)/,
                replace: "$&||$self.shouldShowStalkerOverview(arguments[0].user.id)"
            }
        },
        {
            find: 'section:"MUTUAL_FRIENDS"',
            replacement: {
                match: /\.openUserProfileModal.+?\)}\)}\)(?<=,(\i)&&(\i)&&\(0,\i\.jsxs?\)\((\i(?:\.\i)?),{className:(\i)\.divider}\).+?)/,
                replace: (m, hasMutualGuilds, hasMutualFriends, DividerComponent) => "" +
                    `${m},$self.StalkerOverviewComponent({userId:arguments[0].user.id, hasDivider:${hasMutualGuilds}||${hasMutualFriends}, Divider:${DividerComponent}})`
            }
        }
    ],
    shouldShowStalkerOverview: (userId: string) => {
        return getWhitelistedIdSet().has(userId);
    },
    StalkerOverviewComponent: ErrorBoundary.wrap(({ userId, Divider }: { userId: string; Divider?: any; }) => {
        const [_, forceUpdate] = useState(0);

        useEffect(() => {
            const interval = setInterval(() => forceUpdate(n => n + 1), 1000);
            return () => clearInterval(interval);
        }, []);

        if (!getWhitelistedIdSet().has(userId)) return null;

        const currentStatus = PresenceStore.getStatus(userId);
        const online = isOnlineStatus(currentStatus);
        const clientStatus = getClientStatusSnapshot(userId);
        const { userLogs, lastOnlineLog, lastOfflineLog } = getOverviewLogInfo(userId);
        const now = Date.now();
        let text: string;
        let lastSeenText = "Unknown";

        if (online) {
            text = lastOnlineLog
                ? `Online for ${getDurationLabel(now - lastOnlineLog.timestamp)}`
                : "Online";
        } else if (lastOfflineLog) {
            text = `Offline for ${getDurationLabel(now - lastOfflineLog.timestamp)}`;
            lastSeenText = new Date(lastOfflineLog.timestamp).toLocaleString();
        } else {
            text = "Offline";
        }

        const totalLogs = userLogs.length;

        const body = (
            <div className="stalker-overview-card-body">
                <div className="stalker-overview-platforms">
                    <PlatformPresenceRow clientStatus={clientStatus} overallStatus={currentStatus} />
                </div>
                <div className="stalker-overview-stat">
                    <span className="stalker-overview-stat-label">Duration</span>
                    <span className="stalker-overview-stat-value">{text}</span>
                </div>
                {!online && (
                    <div className="stalker-overview-stat">
                        <span className="stalker-overview-stat-label">Last Seen</span>
                        <span className="stalker-overview-stat-value">{lastSeenText}</span>
                    </div>
                )}
                <div className="stalker-overview-stat">
                    <span className="stalker-overview-stat-label">Total Logs</span>
                    <span className="stalker-overview-stat-value">{totalLogs}</span>
                </div>
                <div className="stalker-overview-actions">
                    <button
                        type="button"
                        className="stalker-overview-view-btn"
                        onClick={() => openPresenceHistoryModal(userId)}
                    >
                        <HistoryIcon size={16} />
                        View Logs
                    </button>
                </div>
            </div>
        );

        if (Divider !== undefined) {
            return (
                <div className="stalker-overview-card">
                    <div className="stalker-overview-card-header">
                        <span className="stalker-overview-card-header__title">
                            <StalkerIcon />
                            Activity Tracker
                        </span>
                    </div>
                    {body}
                </div>
            );
        }

        return (
            <Section title="Activity Tracker">
                <div className="stalker-overview-card" style={{ margin: 0 }}>
                    {body}
                </div>
            </Section>
        );
    }),
    flux: {
        async USER_PROFILE_FETCH_SUCCESS(payload: any) {
            try {
                const userProfile = payload?.userProfile;
                if (!userProfile) return;

                const { user } = userProfile;
                if (!user || !user.id) return;

                const { id } = user;
                if (!getWhitelistedIdSet().has(id)) return;

                const cur = UserStore.getUser(id);
                if (!cur) return;

                const prev = lastKnownUsers.get(id);
                const profileData = userProfile.user_profile || {};

                const connectedAccounts = (userProfile.connected_accounts || []).map((acc: any) => ({
                    type: acc.type,
                    name: acc.name,
                    verified: acc.verified
                }));

                const currentAvatar = cur.avatar ?? null;
                const currentBanner = profileData.banner ?? user.banner ?? cur.banner ?? null;
                const status = PresenceStore.getStatus(id);
                const isOnline = status && status !== "offline" && status !== "invisible";
                const currentActivities = PresenceStore.getActivities(id) || [];
                const customStatusActivity = currentActivities.find(a => a?.type === 4);
                const customStatus = isOnline
                    ? (customStatusActivity ? (customStatusActivity.state ?? null) : null)
                    : (prev?.customStatus ?? null);
                const customStatusEmoji = isOnline
                    ? (customStatusActivity ? captureCustomStatusEmoji(customStatusActivity) : null)
                    : (prev?.customStatusEmoji ?? null);

                // Merge user + full profile payload for cosmetics (frame, deco, nameplate, effect, theme)
                const cosmetics = extractProfileCosmetics(
                    { ...cur, ...user, collectibles: user.collectibles ?? (cur as any).collectibles },
                    { ...userProfile, user_profile: profileData, ...profileData }
                );

                // Prefer top-level fetch payload; fall back to nested user_profile.
                // Missing keys stay undefined so lean follow-ups don't wipe mutuals.
                const mutuals = {
                    ...extractMutualsFromProfilePayload(profileData),
                    ...extractMutualsFromProfilePayload(userProfile),
                };

                const theme_colors = cosmetics.theme_colors ?? profileData.theme_colors ?? null;
                const newSnapshot: ProfileSnapshot = {
                    username: cur.username,
                    avatar: currentAvatar,
                    discriminator: cur.discriminator,
                    global_name: (cur as any).global_name ?? (cur as any).globalName ?? null,
                    bio: profileData.bio ?? null,
                    banner: currentBanner,
                    banner_color: resolveTrackedBannerColor(cur, profileData, theme_colors)
                        ?? resolveTrackedBannerColor(cur, userProfile, theme_colors),
                    avatarDecoration: cosmetics.avatarDecoration,
                    avatarDecorationData: cosmetics.avatarDecorationData,
                    connected_accounts: connectedAccounts,
                    pronouns: profileData.pronouns ?? null,
                    theme_colors,
                    emoji: profileData.emoji ?? null,
                    customStatus,
                    customStatusEmoji,
                    nameplate: cosmetics.nameplate,
                    nameplateData: cosmetics.nameplateData,
                    profileEffect: cosmetics.profileEffect,
                    profileEffectData: cosmetics.profileEffectData,
                    mutual_friends_count: mutuals.mutual_friends_count,
                    mutual_guilds_count: mutuals.mutual_guilds_count,
                    mutual_friends: mutuals.mutual_friends,
                    mutual_guilds: mutuals.mutual_guilds,
                };
                const mergedSnapshot = mergeProfileSnapshots(prev, newSnapshot);

                if (!prev) {
                    await persistProfileSnapshot(id, mergedSnapshot);
                    void archiveProfileAssets(id, mergedSnapshot);
                    return;
                }
                const changes = detectProfileChanges(prev, mergedSnapshot);
                await persistProfileSnapshot(id, mergedSnapshot);

                if (changes.length > 0) {
                    logger.info(`Profile changes detected for ${cur.username}:`, changes);
                    const userConfig = getUserConfig(id);
                    if (userConfig.logProfileChanges) {
                        queueProfileChangeLog({
                            userId: id,
                            username: cur.username,
                            discriminator: cur.discriminator,
                            before: prev,
                            after: mergedSnapshot,
                            changes,
                            onLog: entry => {
                                if (!userConfig.notifyProfileChanges) return;
                                const fields = entry.profileChanges?.changedFields ?? changes;
                                const filteredChanges = fields.filter(change => {
                                    if (change === "username" && userConfig.notifyUsername !== false) return true;
                                    if (change === "avatar" && userConfig.notifyAvatar !== false) return true;
                                    if (change === "banner" && userConfig.notifyBanner !== false) return true;
                                    if (change === "bio" && userConfig.notifyBio !== false) return true;
                                    if (change === "pronouns" && userConfig.notifyPronouns !== false) return true;
                                    if (change === "display_name" && userConfig.notifyGlobalName !== false) return true;
                                    if (!["username", "avatar", "banner", "bio", "pronouns", "display_name"].includes(change)) return true;
                                    return false;
                                });
                                if (!filteredChanges.length) return;
                                try {
                                    showNotification({
                                        title: `${cur.username} updated profile`,
                                        body: filteredChanges.map(c => getProfileChangeLabel(c)).join(", "),
                                        icon: cur.avatar ? `https://cdn.discordapp.com/avatars/${id}/${cur.avatar}.png?size=64` : undefined
                                    });
                                } catch { /* ignore */ }
                            },
                        });
                    }
                }
            } catch (e) {
                logger.error("Error in USER_PROFILE_FETCH_SUCCESS handler", e);
            }
        },
        async USER_UPDATE(payload: any) {
            try {
                const user = payload?.user;
                if (!user || !user.id) return;

                const { id } = user;
                if (!getWhitelistedIdSet().has(id)) return;

                const prev = lastKnownUsers.get(id);
                if (!prev) return;

                const cur = UserStore.getUser(id);
                if (!cur) return;
                const status = PresenceStore.getStatus(id);
                const isOnline = status && status !== "offline" && status !== "invisible";
                const currentActivities = PresenceStore.getActivities(id) || [];
                const capturedSnapshot = captureProfileSnapshot(cur, UserProfileStore, currentActivities);
                if (capturedSnapshot.bio === undefined) {
                    // Throttled: USER_UPDATE can fire often and an unpopulated
                    // UserProfileStore would otherwise mean a request per event
                    const lastFetch = profileFetchTimestamps.get(id) ?? 0;
                    if (Date.now() - lastFetch > PROFILE_FETCH_THROTTLE_MS) {
                        profileFetchTimestamps.set(id, Date.now());
                        Promise.resolve(fetchUserProfile(id)).catch(e => logger.debug("Throttled profile fetch failed", id, e));
                    }
                }
                if (!isOnline && prev.customStatus !== undefined) {
                    capturedSnapshot.customStatus = prev.customStatus;
                    if (prev.customStatusEmoji !== undefined) {
                        capturedSnapshot.customStatusEmoji = prev.customStatusEmoji;
                    }
                }
                const mergedSnapshot = mergeProfileSnapshots(prev, capturedSnapshot);
                const changes = detectProfileChanges(prev, mergedSnapshot);
                await persistProfileSnapshot(id, mergedSnapshot);

                if (changes.length > 0) {
                    logger.info(`USER_UPDATE changes for ${cur.username}:`, changes);
                    const userConfig = getUserConfig(id);
                    if (userConfig.logProfileChanges) {
                        queueProfileChangeLog({
                            userId: id,
                            username: cur.username,
                            discriminator: cur.discriminator,
                            before: prev,
                            after: mergedSnapshot,
                            changes,
                            onLog: entry => {
                                if (!userConfig.notifyProfileChanges) return;
                                const fields = entry.profileChanges?.changedFields ?? changes;
                                const filteredChanges = fields.filter(change => {
                                    if (change === "username" && userConfig.notifyUsername !== false) return true;
                                    if (change === "avatar" && userConfig.notifyAvatar !== false) return true;
                                    if (change === "banner" && userConfig.notifyBanner !== false) return true;
                                    if (change === "bio" && userConfig.notifyBio !== false) return true;
                                    if (change === "pronouns" && userConfig.notifyPronouns !== false) return true;
                                    if (change === "display_name" && userConfig.notifyGlobalName !== false) return true;
                                    if (!["username", "avatar", "banner", "bio", "pronouns", "display_name"].includes(change)) return true;
                                    return false;
                                });
                                if (!filteredChanges.length) return;
                                try {
                                    showNotification({
                                        title: `${cur.username} updated profile`,
                                        body: filteredChanges.map(c => getProfileChangeLabel(c)).join(", "),
                                        icon: cur.avatar ? `https://cdn.discordapp.com/avatars/${id}/${cur.avatar}.png?size=64` : undefined
                                    });
                                } catch { /* ignore */ }
                            },
                        });
                    }
                }
            } catch (e) {
                logger.error("Error in USER_UPDATE handler", e);
            }
        },
        TYPING_START(evt: any) {
            try {
                const userId = evt?.user?.id ?? evt?.userId ?? evt?.actor?.id;
                if (!userId) return;
                // Whitelist first — this fires for every typing user everywhere
                if (!getWhitelistedIdSet().has(userId)) return;

                const channelId = evt?.channelId ?? evt?.channel?.id ?? null;
                const user = UserStore.getUser(userId);
                if (!user) return;

                const now = Date.now();
                const cooldownExpiry = typingCooldowns.get(userId);
                if (cooldownExpiry && now < cooldownExpiry) return;

                const userConfig = getUserConfig(userId);
                const conversationWindowMinutes = userConfig.typingConversationWindow ?? 10;
                const conversationWindow = conversationWindowMinutes * 60_000;

                const lastCurrentUserMessage = recentCurrentUserMessages.get(channelId);
                if (lastCurrentUserMessage && (now - lastCurrentUserMessage) < conversationWindow) return;

                const lastStalkedUserMessage = recentCurrentUserMessages.get(`${channelId}-${userId}`);
                if (lastStalkedUserMessage && (now - lastStalkedUserMessage) < conversationWindow) return;

                if (userConfig.notifyTyping) {
                    try {
                        const channel = channelId ? ChannelStore.getChannel(channelId) : null;
                        const guildId = channel?.guild_id;
                        const guild = guildId ? GuildStore.getGuild(guildId) : null;

                        let contextText = "in DMs";
                        if (guild) {
                            contextText = `in ${guild.name}`;
                        } else if (channel && channel.type === 3) {
                            contextText = `in ${channel.name || "Group DM"}`;
                        }

                        const snapshot = lastKnownUsers.get(userId);
                        const avatarUrl = snapshot ? (snapshot.avatar ? `https://cdn.discordapp.com/avatars/${userId}/${snapshot.avatar}.png?size=64` : null) : null;

                        showNotification({
                            title: `${user.username} is typing`,
                            body: contextText,
                            icon: avatarUrl ?? undefined
                        });

                        typingCooldowns.set(userId, now + 20_000);
                    } catch (e) {  }
                }
            } catch (e) {
                logger.error("Typing listener error", e);
            }
        },
        MESSAGE_CREATE(msg: any) {
            try {
                const payload = msg?.message ?? msg;
                const author = payload?.author ?? msg?.author ?? msg?.message?.author ?? msg?.user;
                const authorId = author?.id ?? msg?.authorId;

                if (!authorId) return;

                const channelId = payload?.channel_id ?? payload?.channelId ?? msg?.channel_id ?? msg?.channelId ?? msg?.channel?.id ?? null;

                if (channelId && authorId === UserStore.getCurrentUser()?.id) {
                    recentCurrentUserMessages.set(channelId, Date.now());
                }

                // Whitelist before any further store lookups — this fires for every message
                if (!getWhitelistedIdSet().has(authorId)) return;

                const messageId = payload?.id ?? msg?.id ?? null;
                const channel = channelId ? ChannelStore.getChannel(channelId) : null;
                const channelName = channel?.name;

                if (channelId) {
                    recentCurrentUserMessages.set(`${channelId}-${authorId}`, Date.now());
                }

                const guildId = payload?.guild_id ?? payload?.guildId ?? msg?.guild_id ?? msg?.guildId ?? msg?.guild?.id ?? null;
                if (!guildId || guildId === "@me") return;

                const userConfig = getUserConfig(authorId);

                const shouldProcess = (() => {
                    if (userConfig.serverFilterMode === "all") return true;
                    if (userConfig.serverFilterMode === "whitelist") return userConfig.serverList.includes(guildId);
                    if (userConfig.serverFilterMode === "blacklist") return !userConfig.serverList.includes(guildId);
                    return true;
                })();

                if (!shouldProcess) return;
                if (!userConfig.logMessages) return;

                let content = payload?.content ?? msg.content ?? "";
                const limit = 100;
                if (limit > 0 && content.length > limit) content = content.slice(0, limit) + "...";

                const user = UserStore.getUser(authorId) ?? author;
                const guildName = guildId ? GuildStore?.getGuild?.(guildId)?.name : undefined;

                if (userConfig.logMessages) {
                    addPresenceLog({
                        userId: authorId,
                        username: user?.username ?? author?.username ?? "unknown",
                        discriminator: user?.discriminator ?? author?.discriminator,
                        timestamp: Date.now(),
                        previousStatus: undefined,
                        currentStatus: PresenceStore.getStatus(authorId) ?? null,
                        guildId,
                        clientStatus: {},
                        activitySummary: "message",
                        clientStatusSummary: undefined,
                        guildName: guildName ?? null,
                        type: "message",
                        channelId,
                        messageContent: content,
                        messageId,
                        channelName
                    } as any);
                }

                typingCooldowns.set(authorId, Date.now() + 20_000);

                if (userConfig.notifyMessages) {
                    try {
                        const channel = channelId ? ChannelStore.getChannel(channelId) : null;
                        const guild = guildId ? GuildStore.getGuild(guildId) : null;

                        let contextText = "in DMs";
                        if (guild) {
                            contextText = `in ${guild.name}`;
                        } else if (channel && channel.type === 3) {
                            contextText = `in ${channel.name || "Group DM"}`;
                        }

                        const snapshot = lastKnownUsers.get(authorId);
                        const avatarUrl = snapshot ? (snapshot.avatar ? `https://cdn.discordapp.com/avatars/${authorId}/${snapshot.avatar}.png?size=64` : null) : null;

                        showNotification({
                            title: `${user?.username ?? author?.username ?? "User"} sent a message ${contextText}`,
                            body: content || "(message hidden)",
                            icon: avatarUrl ?? (user?.avatar ? `https://cdn.discordapp.com/avatars/${authorId}/${user.avatar}.png?size=64` : undefined)
                        });
                    } catch (e) {  }
                }
            } catch (e) {
                logger.error("Message listener error", e);
            }
        }
    },
    presenceListener: null as any,
    presencePrimed: false,
    deferredLoadTimeout: null as number | null,
    async start() {
        this.presencePrimed = false;


        await Promise.all([
            loadLastOfflineTimestamps(),
            loadProfileSnapshots(),
            loadUserConfigs()
        ]);

        // Backfill local avatar/banner archive — only for users still tracked
        const whitelistedSet = getWhitelistedIdSet();
        for (const [uid, snap] of lastKnownUsers) {
            if (whitelistedSet.has(uid)) void archiveProfileAssets(uid, snap);
        }

        this.presenceListener = () => {
            try {
                const whitelistedIds = getWhitelistedIds();
                if (!this.presencePrimed) {
                    for (const userId of whitelistedIds) {
                        primePresenceState(userId);
                    }
                    this.presencePrimed = true;
                    return;
                }

                for (const userId of whitelistedIds) {
                    // Users tracked after startup: seed state, never log a spurious first transition
                    if (!lastKnownStatuses.has(userId)) {
                        primePresenceState(userId);
                        continue;
                    }

                    // ── Cheap change detection first; snapshot work only when something differs ──
                    const currentStatus = PresenceStore.getStatus(userId);
                    const previousStatus = lastKnownStatuses.get(userId) ?? null;
                    const statusChanged = currentStatus !== undefined && previousStatus !== currentStatus;

                    const currentClientStatus = getClientStatusSnapshot(userId);
                    const previousClientStatus = lastKnownClientStatuses.get(userId) ?? {};
                    const clientStatusChanged = !clientStatusesEqual(previousClientStatus, currentClientStatus);

                    const currentActivities = PresenceStore.getActivities(userId) || [];
                    const previousActivities = lastKnownActivities.get(userId) || [];
                    const sameActivityRefs = currentActivities.length === previousActivities.length
                        && currentActivities.every((a, i) => a === previousActivities[i]);

                    if (!statusChanged && !clientStatusChanged && sameActivityRefs) continue;

                    let activitiesChanged = false;
                    let customStatusChanged = false;
                    let activitySnapshot: any[] = lastKnownActivitySnapshots.get(userId) ?? [];
                    if (!sameActivityRefs) {
                        const previousSnapshot = lastKnownActivitySnapshots.get(userId)
                            ?? getActivitySnapshots(previousActivities);
                        try {
                            activitySnapshot = getActivitySnapshots(currentActivities);
                        } catch (e) {
                            logger.error("Failed to snapshot activities", e);
                            activitySnapshot = [];
                        }
                        activitiesChanged = !activitiesSnapshotsEqual(previousSnapshot, activitySnapshot);

                        const fingerprint = customStatusFingerprintOf(currentActivities.find(a => a?.type === 4));
                        customStatusChanged = fingerprint !== (lastKnownCustomStatusFingerprints.get(userId) ?? "");

                        // Update caches immediately (before any async work) so overlapping
                        // emits can never re-detect — and double-log — the same change.
                        lastKnownActivities.set(userId, currentActivities);
                        lastKnownActivitySnapshots.set(userId, activitySnapshot);
                        lastKnownCustomStatusFingerprints.set(userId, fingerprint);
                    }

                    if (statusChanged) lastKnownStatuses.set(userId, currentStatus ?? null);
                    if (clientStatusChanged) lastKnownClientStatuses.set(userId, currentClientStatus);

                    if (customStatusChanged) {
                        handleCustomStatusProfileChange(userId, currentStatus, currentActivities);
                    }

                    if (!statusChanged && !activitiesChanged && !clientStatusChanged) continue;

                    const clientStatusSummary = summarizeClientStatus(currentClientStatus);

                    // Track pure mobile-online candidate before overwriting last-known state
                    const prevCandidate = mobileOnlineCandidates.get(userId) === true;
                    const nextCandidate = updateMobileOnlineCandidate(
                        prevCandidate,
                        previousClientStatus?.mobile,
                        currentClientStatus?.mobile,
                        currentStatus
                    );
                    mobileOnlineCandidates.set(userId, nextCandidate);

                    const user = UserStore.getUser(userId);
                    if (!user) continue;

                    let offlineDuration: number | undefined;
                    let onlineDuration: number | undefined;
                    const now = Date.now();

                    const { result: deviceTimings, changed: deviceChange } = updateDeviceTimings(userId, currentStatus, currentClientStatus, now);

                    // Per-platform flips (mobile online while desktop already online, etc.)
                    const rawPlatformChanges = diffClientStatuses(previousClientStatus, currentClientStatus);
                    const platformChanges: PlatformStatusChange[] = rawPlatformChanges.map(c => {
                        // Attach how long previous status lasted on this device from deviceTimings
                        const ended = deviceTimings.find(
                            (t: any) => t.device === c.device && t.end === now && (t.status ?? "").toLowerCase() === c.previousStatus
                        );
                        const previousDurationMs = ended?.start ? now - ended.start : undefined;
                        return { ...c, previousDurationMs };
                    });

                    // Chips: one entry per device — ended segment for flips, else ongoing.
                    // Deduped by device so we never emit Mobile Online three times.
                    const platformDurations: PlatformDuration[] = [];
                    const durationDevices = new Set<string>();
                    for (const change of platformChanges) {
                        const dev = (change.device ?? "").toLowerCase();
                        if (!dev || durationDevices.has(dev)) continue;
                        if (change.previousDurationMs != null && change.previousDurationMs > 0) {
                            durationDevices.add(dev);
                            platformDurations.push({
                                device: change.device,
                                status: change.previousStatus,
                                durationMs: change.previousDurationMs,
                                ongoing: false,
                            });
                        }
                    }
                    // Ongoing durations on platforms that didn't flip this tick
                    for (const timing of deviceTimings) {
                        if (timing.end != null) continue;
                        const st = (timing.status ?? "").toLowerCase();
                        const dev = (timing.device ?? "").toLowerCase();
                        if (!dev || durationDevices.has(dev)) continue;
                        if (!st || st === "offline" || st === "invisible") continue;
                        if (platformChanges.some(c => (c.device ?? "").toLowerCase() === dev)) continue;
                        if (!timing.start) continue;
                        const dur = now - timing.start;
                        if (dur <= 0) continue;
                        durationDevices.add(dev);
                        platformDurations.push({
                            device: timing.device,
                            status: st,
                            durationMs: dur,
                            ongoing: true,
                        });
                    }

                    // Overall session durations only on overall online/offline boundary
                    // (do NOT stamp cumulative "Online 2h" on every platform-only flip)
                    if (statusChanged) {
                        if (isOnlineStatus(currentStatus)) {
                            if (!isOnlineStatus(previousStatus)) {
                                const lastOffline = lastOfflineTimestamps.get(userId);
                                if (lastOffline) offlineDuration = now - lastOffline;
                                lastOnlineTimestamps.set(userId, now);
                            }
                        } else if (isOnlineStatus(previousStatus)) {
                            const lastOnline = lastOnlineTimestamps.get(userId);
                            if (lastOnline) onlineDuration = now - lastOnline;
                            persistLastOfflineTimestamp(userId, now);
                        }
                    }

                    // Online (exactly) → Offline on mobile, skipping Idle → often Invisible
                    const potentiallyInvisible = statusChanged && isPotentiallyInvisibleTransition({
                        previousStatus,
                        currentStatus,
                        previousClientStatus,
                        mobileOnlineCandidate: prevCandidate || nextCandidate
                    });

                    if (!isOnlineStatus(currentStatus)) {
                        mobileOnlineCandidates.delete(userId);
                    }

                    const userConfig = getUserConfig(userId);
                    if (!userConfig.logPresenceChanges) continue;

                    const entry = {
                        userId,
                        username: user.username,
                        discriminator: user.discriminator,
                        timestamp: now,
                        // Keep overall prev/curr always when either overall or platform changed
                        // so logs stay readable; undefined previousStatus only for pure activity
                        previousStatus: (statusChanged || platformChanges.length > 0)
                            ? previousStatus
                            : undefined,
                        currentStatus,
                        guildId: undefined,
                        clientStatus: currentClientStatus,
                        previousClientStatus: previousClientStatus ?? undefined,
                        activitySummary: formatActivitySummary(currentActivities),
                        clientStatusSummary,
                        guildName: null,
                        offlineDuration,
                        onlineDuration,
                        activities: activitySnapshot,
                        type: "presence" as const,
                        deviceTimings,
                        deviceChange: deviceChange || platformChanges.length > 0,
                        activityChange: activitiesChanged,
                        platformChanges: platformChanges.length > 0 ? platformChanges : undefined,
                        platformDurations: platformDurations.length > 0 ? platformDurations : undefined,
                        potentiallyInvisible: potentiallyInvisible || undefined
                    };

                    if (statusChanged) {
                        // Status changes always log immediately; drop any queued
                        // activity log so it can't fire a stale entry afterwards.
                        const pending = pendingActivityLogs.get(userId);
                        if (pending) {
                            clearTimeout(pending.timeout);
                            pendingActivityLogs.delete(userId);
                        }
                        addPresenceLog(entry);
                    } else if (activitiesChanged) {
                        // Activity changes debounce 1s (games flicker details rapidly)
                        const pending = pendingActivityLogs.get(userId);
                        if (pending) clearTimeout(pending.timeout);

                        const timeout = setTimeout(() => {
                            addPresenceLog(pendingActivityLogs.get(userId)?.entry ?? entry);
                            pendingActivityLogs.delete(userId);
                        }, 1000);

                        pendingActivityLogs.set(userId, { timeout, entry });
                    } else if (clientStatusChanged) {
                        addPresenceLog(entry);
                    }
                }
            } catch (e) {
                logger.error("Error in presence listener", e);
            }
        };

        PresenceStore.addChangeListener(this.presenceListener);
        addContextMenuPatch("user-context", contextMenuPatch);

        await loadPresenceLogs();
        // Native helpers can register slightly after plugin start — retry once
        this.deferredLoadTimeout = window.setTimeout(() => {
            this.deferredLoadTimeout = null;
            loadPresenceLogs().catch(e => logger.error("Deferred log load failed", e));
        }, 1500);
    },
    async stop() {
        if (this.presenceListener) {
            PresenceStore.removeChangeListener(this.presenceListener);
            this.presenceListener = null;
        }
        removeContextMenuPatch("user-context", contextMenuPatch);

        if (this.deferredLoadTimeout != null) {
            clearTimeout(this.deferredLoadTimeout);
            this.deferredLoadTimeout = null;
        }

        // Clear all pending timers and in-memory state so a re-enable starts clean
        resetTrackerRuntimeState();
        this.presencePrimed = false;
    }
});

const contextMenuPatch: NavContextMenuPatchCallback = (children, props) => {
    if (!props || props?.user?.id === UserStore.getCurrentUser().id) return;

    if (!children.some(child => child?.props?.id === "stalker-v1")) {
        const userId = props.user.id;
        const isWhitelisted = isInWhitelist(userId);
        const menuItems = [
            <Menu.MenuSeparator key="stalker-sep" />,
            <Menu.MenuItem
                key="stalker-item"
                id="stalker-v1"
                label={isWhitelisted ? "Stop Tracking" : "Track User"}
                icon={isWhitelisted ? EyeOffIcon : EyeIcon}
                action={() => isWhitelisted ? unStalkUser(userId) : stalkUser(userId)}
            />,
        ];

        if (isWhitelisted) {
            menuItems.push(
                <Menu.MenuItem
                    id="stalker-view-log"
                    label="Presence History"
                    icon={CtxHistoryIcon}
                    action={() => openPresenceHistoryModal(userId)}
                />
            );
        }

        children.push(...menuItems);
    }
};

export { settings };

