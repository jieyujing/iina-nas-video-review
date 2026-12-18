# IINA NAS Video Review

**Turn IINA into a lightweight video review workstation.** Browse ordinary local folders or mounted SMB folders, keep or delete videos, resume review progress, and pre-generate Timeline thumbnails as soon as playback loads.

[简体中文](README.md) · **v0.2.97 Beta pre-release** · [GPL-3.0](LICENSE) · [Releases](https://github.com/jieyujing/iina-nas-video-review/releases)

Multiple folders retain separate Review checkpoints; select one in the sidebar. Only one Review plays at a time. UNKNOWN deletion records remain intact and block new deletes without blocking non-destructive Review. Running or paused deletions still block starting a new Review. The sidebar explains why and offers a confirmed cancellation path for unissued deletion jobs; Add Folder still saves a bookmark without switching the active source.

> [!WARNING]
> **D permanently removes the current Review video.** The plugin runs `/bin/rm` against a local or SMB pathname, bypassing Trash. Although it verifies the source, folder and file before requesting native confirmation by default (which can be explicitly disabled), it is **not an atomic identity-conditional delete** and is subject to TOCTOU races. Test with disposable media; keep NAS snapshots/backups for SMB sources.

## Features

| Feature | Details |
| --- | --- |
| Folder navigation | Bookmark folders, browse files and play directly in IINA |
| Review queue (v0.2.64 fix) | Natural EOF or scrubbing a verified loaded pending video to the last seconds or exact 100% records KEEP, including when mpv clears the URL before delivering a final time-position update. Stop, middle seeks, unrelated files and stale EOF are excluded. |
| Full queue browsing | Scroll up/down to load adjacent bounded 120-row windows all the way through the Review queue, without changing playback or KEEP progress |
| Resume (v0.2.89) | Saves KEEP decisions and queue progress locally; startup only shows saved progress, and explicit Resume re-verifies the original local folder or SMB share |
| Directory history progress hint (v0.2.97) | Opening a directory with a saved Review record shows a history progress percentage at the top of the file list (processed KEEP/DELETED/MISSING over total); hidden when no history exists and refreshed live from Review state |
| Sidebar auto-collapse (v0.2.90) | The plugin sidebar collapses after 5 seconds without pointer, scroll or keyboard interaction; activity resets the timer |
| Hotkeys | Video Review: `K` Keep & Next, `D` delete active video; Directory mode: `D` delete selected child folder; `0` open Timeline |
| Delete confirmation option | Optional persistent Skip delete confirmation switch in Review (off by default); failure dialogs and UNKNOWN safeguards remain in place |
| Serialized background deletion queue (v0.2.63) | SMB D durably queues the currently loaded video and advances; D-D-D and K remain available during prior deletions. A single worker revalidates the SMB target before each rm. Local D performs an individually confirmed identity re-check and delete. DELETED is recorded only on confirmed success; failure never rewinds playback, UNKNOWN pauses further destructive work without retries. |
| Restart and UNKNOWN reconciliation (v0.2.65) | Resume no longer rewinds the foreground cursor to an old UNKNOWN job; an unrelated pending item remains reviewable. Manual reconciliation checks the durable job and original SMB path, rather than a single legacy deletion journal. If still present it only acknowledges the old operation; if absent a confirmation can update the original Review entry. Unissued jobs remain paused. |
| End & Exit Review (v0.2.80) | Explicitly confirm leaving Review without deleting files or clearing KEEP, unfinished checkpoints, UNKNOWN or PAUSED delete records. Auto-resume is suspended until manually resumed. Active RUNNING/QUEUED operations block exit. |
| Post-exit Discard feedback (v0.2.83) | A compact 'Review ended / progress saved' banner offers manual Resume or checkpoint management. Discard explicitly explains refusal when UNKNOWN/PAUSED delete jobs remain, without clearing journal state. |
| UNKNOWN for previously KEEP-marked absent video (v0.2.80) | Double verification of the original SMB source and missing path plus explicit user confirmation can reconcile the old UNKNOWN while preserving KEEP. No retry or attribution of the missing file to the plugin. |
| Delete queue completion indicator (v0.2.66) | Persistent Review status line differentiates running, pending, paused, UNKNOWN, failed and durably completed deletions. Safe to close IINA is shown only after all deletion jobs settle; failures and reconciled jobs are reported separately rather than counted as successful deletes. |
| Compact Review UI (v0.2.67) | Main panel emphasizes numeric overview, K/D actions, compact deletion status and media list; NAS backup controls, shortcut diagnostics and long-form safety notes move into collapsed Advanced Settings & Help. UNKNOWN reconciliation, resume actions and critical errors remain visible. |
| Live Review counts | Display the remaining non-deleted/non-missing video count plus KEEP/DELETED/MISSING totals; the underlying snapshot indices remain stable for paging and resume |
| Directory mode (v0.2.60) | Choose a subfolder of a verified SMB root, double-click to enter, press D or the delete button to recursively remove the selected directory and all descendants after two separate native confirmations |
| Timeline | Prefetch on video load; default 10 min/sample, configurable 1–60; 35 thumbnails per page, no 40-frame total cap |
| Decode and cache | Serialized FFmpeg jobs, JPEGs stored on the Mac, VideoToolbox preferred for HEVC |
| Post-delete cleanup | A confirmed SMB D removal queues cleanup of that video's plugin JPEGs; failed jobs retry on IINA startup |
| Restart recovery | Reconnecting the original SMB share may change local `st_dev`; after the share is available, clicking Resume retries recovery without scanning at startup |
| Automatic NAS backup | **Enabled by default** for verified SMB Review folders; writes portable state under `.iina-nas-review` after local KEEP, with persistent per-folder pause and safe retry |

## Requirements

- macOS and an [IINA](https://iina.io/) version supporting plugins.
- A local video folder can be used directly; SMB video folders must be mounted in Finder with appropriate permissions (for example, `/Volumes/ShareName`).
- `ffmpeg` and `ffprobe` for Timeline. **The current implementation expects Apple Silicon Homebrew paths** under `/opt/homebrew/bin`; other locations are not auto-detected.
- Node.js, npm, Python 3 and `zip` for source builds.

```bash
brew install ffmpeg
```

## Installation

Download the `.iinaplgz` from [Releases](https://github.com/jieyujing/iina-nas-video-review/releases) and use **IINA → Settings → Plugins → Install from File**. Alternatively, build it yourself:

```bash
git clone https://github.com/jieyujing/iina-nas-video-review.git
cd iina-nas-video-review/viewer-fork
npm install
npm test
npm run build
python3 scripts/package_dev.py
(cd release-staging && zip -qr ../../nas-review-file-viewer-0.2.67.iinaplgz Info.json LICENSE THUMBNAILS_MIT_LICENSE.md UPSTREAM.md pref.html dist)
```

## Quick start

1. Add a local folder or a Finder-mounted SMB folder with the sidebar `+` button, then start Review.
2. Click a video to play; `K` marks KEEP and advances. Verified natural EOF or deliberately scrubbing to the last seconds automatically saves KEEP and advances (including while paused). Stop, non-terminal seeking and late EOF from another video do not count.
3. Press `D` to inspect the target in the native confirmation by default; enabling Skip delete confirmation in Review bypasses this prompt. Local folders and both recursive and non-recursive SMB Reviews can delete the **actually playing Review video**, including one previously marked KEEP. No folder is removed in video Review mode; Directory mode performs separately confirmed recursive deletion. An `/bin/rm` exit code of 0 indicates command success; nonzero exits show the system error; an indeterminate exit becomes `UNKNOWN` and is not blindly retried.
4. Press `0` for Timeline. Prefetch starts on video load; unfinished pages show progress. Switching videos stops obsolete jobs, and JPEGs are only cached locally.
5. Scroll the Review list in either direction to access all queued items. Only around 120 rows are rendered at a time. Routine KEEP/D status refreshes preserve manual browsing, but an **actual playback change** highlights and centers the newly playing video. Timed-out window requests can be retried by scrolling.
6. **From v0.2.58, NAS folder backups are on by default** for verified SMB Review roots. KEEP/DELETED commit locally first, then mirror into `.iina-nas-review/review-state.v1.json`. Click **Pause NAS backup** to suspend this specific folder; the pause survives restarts and other unpaused folders remain enabled by default. Click **Enable NAS folder backup** to resume. `synced` means the mirror succeeded, `pending` means it can retry, and `conflict` means the plugin refused to overwrite another writer or divergent state.
7. If the local checkpoint is genuinely absent, mount the original SMB folder in Finder, select it in NAS Review and use **Restore Review from NAS backup…**. Import is explicit, validates source and inventory, and never auto-plays or deletes media. Existing local checkpoint bytes (even invalid/stale) are not overwritten.
8. **Directory mode (v0.2.60 local test candidate):** From Folders, enable **Directory mode**, single-click a child folder to select, double-click to enter, then press `D` or click **Permanently delete selected folder…**. Both native confirmations are mandatory, regardless of the video skip-confirmation setting. The plugin rejects deletion of the bookmark or SMB mount root, reported symlinks, a folder containing the active player item, or when an unfinished Review checkpoint exists. Recursive `/bin/rm -r` is pathname-based, non-atomic and irreversible; real SMB deletion is not yet accepted in IINA. Keep NAS backups or snapshots.

## Safety and privacy

- KEEP is a Review decision, **not a backup**; no copy or write protection is created. D bypasses Trash and is irreversible for both local and SMB videos.
- The verified original local or SMB directory is the source of truth on resume: missing media becomes DELETED for queue navigation, without claiming how it was removed.
- Path-based deletion has a race between identity verification and `rm`. Prefer disposable files and NAS snapshots.
- A successful `rm` command and persisted Review progress are tracked separately. A progress failure does not trigger another deletion.
- v0.2.56 accepts a changed local SMBFS device number on reboot only when the original mounted SMB source, path, directory type/inode and inventory checks pass. It also retries a failed boot-time restore on a fresh sidebar-ready event. Resume does not open media automatically. **Do not discard your checkpoint** after a failed mount; inspect the mount path and retry.
- v0.2.57 introduced folder backup using relative paths, a bounded versioned snapshot with a non-cryptographic integrity check, temporary file verification, a lock directory and same-directory rename. **v0.2.58 enables backup by default for verified SMB Review folders**, with an explicit per-folder pause that persists across restarts. Real SMB atomicity/durability varies by server, and automatic multi-Mac merge is not supported; conflicts fail closed. Leftover locks require manual diagnosis. Metadata backups never authorize media deletion, and only simulated SMB test directories were used during development.
- Only a confirmed SMB `/bin/rm` exit code 0 queues precise plugin JPEG cleanup. Cleanup runs behind in-flight FFmpeg tasks, independently from Review progress; failed jobs retry on next IINA startup. Old unidentifiable cache variants are not guessed or bulk-purged.
- **IINA's native `thumb_cache` is never deleted by this feature**, nor are sidecar files or other videos' caches.
- Checkpoints are stored in local IINA preferences, and Timeline JPEGs in a local cache. Sanitize any logs before sharing.
- **Beta limitations:** Not fully validated across IINA versions, Intel Macs or nondefault FFmpeg locations.

## Development and license

Active source: [`viewer-fork/`](viewer-fork/), with `src/` plugin logic, `ui/` sidebar and `tests/` Node tests. Run `cd viewer-fork && npm test && npm run build`.

**GNU GPL v3** applies to the project, preserving the copyright and license of [qktechies/iina-plugin-file-viewer](https://github.com/qktechies/iina-plugin-file-viewer). The Timeline cache parser references [aminozuur/iina-thumbnails](https://github.com/aminozuur/iina-thumbnails) (MIT); see [`viewer-fork/THUMBNAILS_MIT_LICENSE.md`](viewer-fork/THUMBNAILS_MIT_LICENSE.md) and [`viewer-fork/UPSTREAM.md`](viewer-fork/UPSTREAM.md).

Report reproducible issues through [Issues](https://github.com/jieyujing/iina-nas-video-review/issues), **without actual media filenames or unsanitized diagnostics**.
