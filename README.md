<div align="center">

<img src="icon.png" width="120" alt="Activity Tracker icon">

# Activity Tracker

**Presence, profile, and message history for selected Discord users.**

<a href="LICENSE"><img alt="GPL-3.0 license" src="https://img.shields.io/github/license/caffeinepx/activity-tracker-discord"></a>
<img alt="Discord" src="https://img.shields.io/badge/platform-Discord-5865F2?logo=discord&logoColor=white">
<img alt="Vencord" src="https://img.shields.io/badge/Vencord-plugin-ED4245">
<img alt="Equicord" src="https://img.shields.io/badge/Equicord-plugin-3BA55D">
<img alt="TypeScript" src="https://img.shields.io/badge/built%20with-TypeScript-3178C6?logo=typescript&logoColor=white">

</div>

A Vencord / Equicord plugin that logs presence, activity, profile changes, and messages for selected users.

> **Maintained by** Scarlett 🎀 and Grok <img src="./assets/grok-mark-light.svg#gh-light-mode-only" alt="Grok" height="16" /><img src="./assets/grok-mark-dark.svg#gh-dark-mode-only" alt="Grok" height="16" />  
> **This is a fork** of [Ondra-D/vencord-activity-tracker](https://github.com/Ondra-D/vencord-activity-tracker).  
> Original plugin by **Ondra_D**. This fork keeps the core tracking logic and heavily improves the UI + adds many quality-of-life features.

---

### Main Preview

![Main UI](./assets/new/MainUI.png)

*Completely redesigned UI with tracking profile cosmetics, multi-platform tracking, day timeline, and more.*

---

## Features

### Core (from original plugin)
- Presence/status change, Activity & rich presence, Profile change (avatar, banner, username, bio, etc.), Messages logging; and typing notifications with per-user settings & local history retention

### What this fork adds

**History UI**
- New layout
- Day-by-day navigation
- Extra Platform filters (Desktop, Mobile, Web (Core) + Console / VR)
- Live Platform Indicators
- Per-user or Combined history
- Day timeline + Stats charts

**Screenshot Mode**
- Redact / Blur / Black out identities

**Presence intelligence**
- Platform-specific timings and duration chips
- Platform-aware notifications
- “Potentially invisible” mobile detection (Extra Suggestions Welcome, This one I knew myself)

**Toolbar & Context Menu**
- Eye button in the channel toolbar (Equicord)
- Distinct icon when in a tracked user’s DM

**Profile & Cosmetics**
- Tracks user profiles (banner, avatar decoration, nameplate, theme colors)
- Profile-change hover preview
- Mutual friends/servers chips + connection platform icons
- Tracking Bio Changes + Custom status

**Log safety**
- Append-only desktop logs (no more wiping history)
- Import / Export (export is per-user)
- Local avatar/banner/effect archive under `{logsDir}/assets/{userId}/` (jsonl stays hash-only)

**Motion / UI polish**
- Motion-based animations adapted for Equicord (lists, filters, chips, settings)
- Just tons of nice animations overall (toggleable)

---

## Previews

### History & Logs
| Activity Logs | Message Logs |
|---------------|--------------|
| ![Activity Logs](./assets/new/ActivityLogs.png) | ![Message Logs](./assets/new/MessageLogs.png) |

| Profile Logs | Profile Logs Preview |
|---------------|--------------|
| ![Profile Logs](./assets/new/ProfileLogs.png) | ![Profile Logs Preview](./assets/new/ProfileLogsPreviewUpdated.png) 
### Timeline & Stats
| Timeline | Stats |
|----------|-------|
| ![Timeline](./assets/new/Timeline.png) | ![Stats](./assets/new/Stats.png) |

### Toolbar
| Always Visible | User-Specific (tracked DM) |
|----------------|----------------------------|
| ![Toolbar Always Visible](./assets/new/ToolbarAlwaysVisible.png) | ![Toolbar User Specific](./assets/new/ToolbarUserSpecific.png) |

### Screenshot Mode & Settings
| Screenshot Mode | 
|-----------------|
| ![Screenshot Mode](./assets/new/ScreenshotMode.png) | 

| Plugin Settings | User Tracker Settings |
|-----------------|-----------------------|
| ![Plugin Settings](./assets/new/PluginSettings.png) | ![User Tracker Settings](./assets/new/UserTrackerSettings.png) |

---

## Changelog

### 2026-11-04 — Performance overhaul
- Presence listener rewritten: cheap early-outs, cached snapshots, no more duplicate logs from overlapping events
- New log entries no longer embed the whole session's device history (files grew quadratically before — one 18 MB log file held only ~16k entries)
- History modal: memoized everything, rows are memoized components, days cap at 100 rows with "Show more"
- All whole-blob storage writes debounced; log loading parallelized; no full re-read on every modal open
- Motion-primitives tuned (idle cursor spring, batched spotlight, shared observers, off-screen pause) — library and all animations kept
- Dead code and ~450 lines of dead CSS removed; duplicated helpers consolidated
- Fixes: untracking now persists, custom-status change no longer re-captures profiles forever, rapid settings toggles no longer revert

### 2026-08-28 — Animation overhaul
- Added motion-primitives–style animations via the `motion` package (Equicord-safe adapters)
- Plugin + per-user animation settings (lists, filters, status FX, profile spotlight, continuous mode)
- Segmented platform filters with brand-themed sliding pill
- Ongoing chip trail/shimmer, invisible-row glow, profile changed-field trails
- Log card hover washes (status-colored on presence; brand elsewhere)
- Settings accordion for nested notify/filter/anim panels
- Non-Nitro solid banner color from Discord accent / banner color
- Jump-to-message closes the history modal with a short exit animation

### 2026-08-22 — Profile preview revamp, asset archive, platforms & mutuals
- Local avatar / banner / profile-effect archive beside logs (`assets/{userId}/…`)
- Profile-change hover preview redesign (theme ring, nameplate, effects overlay, mutuals, connections)
- Custom status emoji logging + bio emoji / Discord timestamp rendering
- Console + VR platforms in logging, filters, timeline, and tooltips
- Mutual friends/servers change logging with named chips in preview
- Overall tracked-user filter in the history toolbar
- Profile frames experimented with, then reverted (not tracked)

### 2026-08-11 — Profile cosmetics, safer logs, import
- Sidebar cosmetics island (banner, decoration, nameplate, theme)
- Tracking for avatar decoration / nameplate / profile effect / theme colors
- Import logs from exported JSON (merge + dedupe)
- Native append-only logging + multi-folder support
- Export now scoped to the selected user only
- Various duration-chip and scroll fixes

### 2026-08-11 — Multi-platform presence + Timeline/Stats
- Full day timeline (Desktop / Mobile / Web) with zoom
- Day stats tab (combined + per-platform)
- Platform-aware notifications and duration chips
- Three UI style modes
- Screenshot mode coverage for timeline & settings

### 2026-07-31 — Toolbar & context menu
- Channel toolbar eye button (Equicord HeaderBarAPI)
- Context-aware icon (tracked DM vs global)
- Settings for toolbar visibility
- Cleaner context menu labels + icons

### Earlier — Full UI redesign
- Island history modal
- Screenshot modes
- Platform device timings
- Profile overview section
- Logging reliability improvements

---

## Installation

### Equicord (recommended)
1. Clone / copy into `src/userplugins/activity-tracker`
2. Rebuild Equicord
3. Enable **Activity Tracker** (HeaderBarAPI required for toolbar button)

### Vencord
Follow the [official custom plugins guide](https://docs.vencord.dev/installing/custom-plugins/)  
or this [video](https://youtu.be/XmVNRKrphlw?si=XFwjkwU_1bMOjOUc).

> **Note:** Toolbar button requires Equicord’s `HeaderBarAPI`. Everything else works on plain Vencord.

---

## Usage

1. Right-click a user → **Track User**
2. Right-click a tracked user → **Presence History** or **Stop Tracking**
3. Use the **eye** button in the channel toolbar for quick access
4. Open plugin settings for retention, screenshot mode, toolbar options, and UI style
5. In history, click the chart button for **Timeline & Stats**

---

## License

See [LICENSE](./LICENSE).
