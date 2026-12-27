import { PresenceLogEntry } from "./types";

/**
 * Dedupe identity of one log entry — shared by the renderer store and the
 * native module so the value can never drift between them. Import/merge and
 * on-disk dedupe all rely on it staying byte-identical.
 * Sample: "1234567890|1699999999999|presence|online|idle|Game - details"
 */
export function logEntryDedupeKey(log: PresenceLogEntry): string {
    return [
        log.userId ?? "",
        log.timestamp ?? 0,
        log.type ?? "",
        log.previousStatus ?? "",
        log.currentStatus ?? "",
        log.activitySummary ?? "",
    ].join("|");
}
