# Sizes and margins

| Preset | Size | Kept free of text (top / bottom / sides) | Longest |
|---|---|---|---|
| `shorts` | 1080x1920 | 150 / 480 / 84, captions 150 | 180 s, checked |
| `tiktok`, `reels` | 1080x1920 | same | not checked |
| `portrait` | 1080x1350 | 80 / 80 / 84 | not checked |
| `square` | 1080x1080 | 70 / 70 / 84 | not checked |
| `landscape` | 1920x1080 | 70 / 80 / 160 | not checked |

## How sure are these margins?

- **Bottom 480 px, vertical.** Measured once, on published Facebook reels in the web player in November 2026: from y = 1636 down everything was covered by the page name, caption and progress bar, and a dark gradient started near y = 1350. 480 px (y = 1440) stays clear of the covered part.
- **Sides.** Captions use 150 px so the button column on the right does not touch them. This is a cautious choice, not a measurement on every phone.
- **TikTok, YouTube Shorts and Instagram Reels** use the same numbers. We have not measured them separately. `reels` is only an export size for Instagram; nothing here talks to Instagram.

Apps change their layout, and long captions cover more. After publishing the first video, look at it on a phone, and adjust `safe` in `scripts/board.mjs` if something is covered.

The bottom area still gets a background pattern, so the frame does not look cut off.
