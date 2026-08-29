# Activity Tracker (Discord)

A Vencord / Equicord plugin that logs presence, activity, profile changes, and messages for selected users.

> **Maintained by** Scarlett 🎀 and <img src="./assets/grok-mark-light.svg#gh-light-mode-only" alt="Grok" height="16" /><img src="./assets/grok-mark-dark.svg#gh-dark-mode-only" alt="Grok" height="16" /> Grok.  
> **This is a fork** of [Ondra-D/vencord-activity-tracker](https://github.com/Ondra-D/vencord-activity-tracker).  
> Original plugin by **Ondra_D** — this fork keeps the core tracking logic and heavily improves the UI + adds many quality-of-life features.

---

### Main Preview

![Main UI](./assets/new/MainUI.png)

*Completely redesigned island-style history UI with profile cosmetics, multi-platform tracking, day timeline, and more.*

---

## Features

### Core (from original plugin)
- Presence/status change, Activity & rich presence, Profile change (avatar, banner, username, bio, etc.), Messages logging; and typing notifications with per-user settings & local history retention

### What this fork adds

**History UI**
- Island layout (sidebar + main panel)
- Separate views for Presence, Profile, Messages, and Rich Presence
- Day-by-day navigation
- Platform filter (Desktop / Mobile / Web / Console / VR)
- Live platform indicators
- Overall user filter (toolbar eye multi-select)
- Per-user or combined history
- Day timeline + stats charts

**Screenshot Mode**
- Redact / Blur / Black out identities
- Applies to history, timeline, stats, and settings

**Presence intelligence**
- Platform-specific timings and duration chips (incl. Console + VR)
- Platform-aware notifications
- “Potentially invisible” mobile detection

**Toolbar & Context Menu**
- Eye button in the channel toolbar (Equicord)
- Distinct icon when in a tracked user’s DM
- Cleaner context menu labels + icons

**Profile & Cosmetics**
- Activity Tracker section on user profiles
- Sidebar cosmetics island (banner, avatar decoration, nameplate, theme colors, effect shimmer)
- Profile-change hover preview: thicker theme border, nameplate-behind-name, deco on PFP only
- Profile effect overlay from Discord shop media (archived locally)
- Mutual friends/servers chips + connection platform icons
- Bio custom emoji + `<t:…>` timestamps; custom status emoji logged + shown
- Solid banner color fallback (no rainbow default)

**Log safety**
- Append-only desktop logs (no more wiping history)
- Import / Export (export is per-user)
- Loads both new and legacy log folders
- Local avatar/banner/effect archive under `{logsDir}/assets/{userId}/` (jsonl stays hash-only)

**UI Style Modes**
1. Custom UI + theme colors (default)
2. Full Discord-native UI (theme compatibility)

**Motion / UI polish**
- Motion-based animations adapted for Equicord (lists, filters, chips, settings)
- Plugin settings: master switch, per-category toggles, continuous mode (`subtle` / `always` / `hover`)
- Per-user animation overrides in tracker user settings
- Segmented platform filter control (sliding pill, themed with brand colors)
- Ongoing presence chips: border trail + text shimmer
- Potentially-invisible row glow
- Profile-change preview: brand trail on changed fields
- Soft status/brand hover wash on log cards
- Settings sub-panels accordion when logging/notify toggles flip
- Non-Nitro solid banner accent color (`accentColor` / `bannerColor`) when no banner image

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
