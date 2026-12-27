/**
 * Shared identity rendering with screenshot-mode redaction.
 * Used by the History modal, Timeline/Stats and the user settings modal —
 * previously each had its own near-identical copy.
 */
import { UserStore } from "@webpack/common";

import { type ScreenshotRedactMode } from "../settings";
import { cdnAvatarUrl, defaultDiscordAvatarUrl, redactMask } from "../utils";

export function UserAvatar({
    userId,
    username,
    screenshotMode,
    redactMode,
    sizeClass,
    fallbackClass,
}: {
    userId: string;
    username?: string | null;
    screenshotMode?: boolean;
    redactMode?: ScreenshotRedactMode;
    sizeClass?: string;
    /** Class for the letter-fallback element (defaults to the log-entry one). */
    fallbackClass?: string;
}) {
    const user = UserStore.getUser(userId);
    const realUrl = user?.avatar ? cdnAvatarUrl(userId, user.avatar) : null;
    const baseClass = sizeClass ?? "stalker-log-entry__avatar";

    if (screenshotMode) {
        const mode = redactMode ?? "redact";
        if (mode === "redact") {
            return (
                <img
                    src={defaultDiscordAvatarUrl(userId)}
                    alt=""
                    className={`${baseClass} stalker-ss-avatar stalker-ss-avatar--redact`}
                />
            );
        }
        if (mode === "blackout") {
            return <div className={`${baseClass} stalker-ss-avatar stalker-ss-avatar--blackout`} aria-hidden />;
        }
        const src = realUrl || defaultDiscordAvatarUrl(userId);
        // blur
        return (
            <img
                src={src}
                alt=""
                className={`${baseClass} stalker-ss-avatar stalker-ss-avatar--blur`}
            />
        );
    }

    if (realUrl) {
        return <img src={realUrl} alt="" className={baseClass} />;
    }
    return (
        <div className={fallbackClass ?? `${baseClass} stalker-log-entry__avatar--fallback`}>
            {username?.charAt(0)?.toUpperCase() ?? "?"}
        </div>
    );
}

export function IdentityName({
    text,
    screenshotMode,
    redactMode,
    className,
    style,
}: {
    text: string;
    screenshotMode: boolean;
    redactMode: ScreenshotRedactMode;
    className?: string;
    style?: Record<string, any>;
}) {
    if (!screenshotMode) {
        return <span className={className} style={style}>{text}</span>;
    }
    if (redactMode === "redact") {
        const display = text.startsWith("@") ? "@user" : "User";
        return <span className={className} style={style}>{display}</span>;
    }
    // blur / blackout: fixed mask so real name never leaks via selection/copy
    const mask = redactMask(text, text.startsWith("@"));
    return (
        <span
            className={`${className ?? ""} stalker-ss-text stalker-ss-text--${redactMode}`.trim()}
            style={style}
            aria-label="redacted"
            title=""
        >
            {mask}
        </span>
    );
}
