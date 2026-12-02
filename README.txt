ZEST - extensions, themes and an ad blocker for the Spotify desktop app (Windows)
================================================================================

INSTALL
  1. You need the normal Spotify desktop app from spotify.com/download
     (the Microsoft Store version won't work). Log in once, then close it.
  2. Unzip this folder somewhere (right-click the zip > Extract All).
  3. Open the folder and double-click  "Apply Zest.cmd".
     If Windows says "Windows protected your PC", click  More info > Run anyway.
  4. Open Spotify and click the  Z  button in the top bar (or press Ctrl+Alt+Z)
     to open the Zest Marketplace and switch extensions and themes on.

AFTER SPOTIFY UPDATES
  Spotify updates remove Zest. Just double-click "Apply Zest.cmd" again.

UNINSTALL
  Double-click "Restore Spotify.cmd".

THE MARKETPLACE
  Extensions  install / remove (needs a reload, the page tells you)
  Themes      click a theme to see its color schemes; switching is instant
  Snippets    small one-click tweaks, instant on/off
  Apps        custom apps (full pages), e.g. Shortcuts
  Installed   everything you have on, in one place
  Gear icon   reload, back up / restore your setup, reset

  Each of Extensions / Themes / Apps has a  Zest | Community  switch.
  Community = Spicetify add-ons from GitHub (same list Spicetify's
  Marketplace uses). Zest includes a Spicetify-compatible API, so most of
  them run. They are made by other people and run inside Spotify with
  your account: only install ones you trust.

MAKE YOUR OWN
  Extensions: put a .js file in the "extensions" folder
              (top comment: // @name, // @description, // @icon, // @tags).
  Themes:     a folder in "themes", same layout as Spicetify themes:
                color.ini   one or more [Scheme] color sets
                user.css    the styling (use the --spice-* color variables)
                theme.js    optional script
                theme.json  optional {"name","description","author","tags"}
                preview.jpg optional picture for the Marketplace card
              Or click "Make a color scheme" in the Marketplace.
  Snippets:   a .css file in "snippets" with @name / @description in a
              top /* comment */.
  Apps:       a folder in "apps" with index.js (defines render()), optional
              style.css and manifest.json - the Spicetify custom-app layout.

NOTE
  Apply Zest downloads Spicetify's class-name map (css-map.json) the first
  time, so community themes can style Spotify. Set "classMap": false in
  config.json to skip that.
  Then run "Apply Zest.cmd" again.
