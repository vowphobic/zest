# Zest

Extensions, themes and an ad blocker for the Spotify desktop app on Windows, with a Marketplace built right into Spotify. Works like Spicetify, and runs most Spicetify community extensions and themes too.

![LULL theme](themes/Lull/preview.jpg)

## Install

Open **PowerShell** and run:

```powershell
iwr -useb https://raw.githubusercontent.com/vowphobic/zest/main/install.ps1 | iex
```

That's it. Spotify restarts with Zest in it. Click the **shopping-bag button next to Home** (or press **Ctrl+Alt+Z**) to open the Marketplace.

You need the normal Spotify app from [spotify.com/download](https://www.spotify.com/download) (not the Microsoft Store version). Log in once before installing.

## Commands

Open a new terminal after installing, then:

| Command | What it does |
|---|---|
| `zest apply` | Put Zest back in after a Spotify update (updates remove it) |
| `zest update` | Get the newest Zest from GitHub and apply it |
| `zest restore` | Turn Zest off and put Spotify back to normal (keeps Zest installed) |
| `zest status` | Show what's installed |
| `zest uninstall` | Remove Zest completely |

## What's inside

**Marketplace** inside Spotify with tabs for Extensions, Themes, Snippets, Apps and Installed, plus a **Community** view that lists Spicetify extensions, themes and apps from GitHub and installs them in one click.

**Extensions (21):** Ad Blocker, Lull Lyrics (word-by-word synced lyrics), Lyrics Subtitles, Volume Booster (up to about 4x louder), Cover Mode, Album Colors, Quick Like, Copy Song Link, Sleep Fade, A-B Loop, Seek Shortcuts, Playback Speed, Song Sampler, Queue Time, Listening Stats, Song Pop-ups, Skip Explicit, Skip Short Tracks, Hide Podcasts, Top Bar Clock, Volume Wheel.

**Themes (25)**, many with several colour schemes:
- Live (animated): LULL, Starry, Bubblegum, Sakura, Synthwave, Rainy Night, Snowfall, Fireflies, Northern Lights, Lava Lamp, and **Your Background** (your own picture, GIF or video)
- Layout and style: Float, Glass, Vinyl, Compact, Minimal, Neon Glow, Cyberpunk, Cozy, Bento, OLED, Pastel, Aurora, Terminal
- Zest Colors: Spotify's layout in 21 colour palettes
- Make your own colour scheme right in the Marketplace, or import a Spicetify `color.ini`

**Snippets (22):** one-click tweaks like round player cover, thicker progress bar, hide buttons, no gaps between panels.

**Spicetify compatibility:** Zest provides a Spicetify-style `Spicetify` API (Player, Platform, React, menus, buttons, popups, GraphQL and more) and Spotify's readable class names, so most community extensions and themes work.

## Make your own

- **Extension:** a `.js` file in `extensions\` with `// @name`, `// @description`, `// @icon`, `// @tags` at the top
- **Theme:** a folder in `themes\` with `color.ini`, `user.css` and optionally `theme.js`, `theme.json`, `preview.jpg`. Add `"live": { "scene": "stars" }` to `theme.json` for an animated background (scenes: lull, stars, hearts, petals, snow, rain, fireflies, synthwave, aurora, lava, image)
- **Snippet:** a `.css` file in `snippets\`
- **App:** a folder in `apps\` with `index.js` (defines `render()`) and `manifest.json`

Then run `zest apply`.

## Good to know

- Zest only changes Spotify's interface files. Your original files are backed up and `zest restore` puts them back.
- Spotify updates remove Zest. Run `zest apply` afterwards.
- The first install downloads Spicetify's class-name map (`css-map.json`) so community themes can style Spotify.
- Community add-ons are made by other people and run inside Spotify with your account. Only install ones you trust.
- Modifying the Spotify app is against Spotify's terms of service. Use at your own risk.
- Zest is not affiliated with Spotify or Spicetify.
