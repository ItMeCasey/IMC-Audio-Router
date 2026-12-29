# IMC Audio Router — Store Submission Guide

Ready-to-paste copy and assets for the **Chrome Web Store** (and **Firefox Add-ons / Edge Add-ons**).

> Note: Chrome blocks extensions (including `agy-chrome-bridge`) from scripting `chrome.google.com/webstore/*`, so the Chrome Web Store upload must be done directly in the open tab.

## Packages

- **Chrome / Edge ZIP:** `dist/imc-audio-router-chrome-2026.12.1.zip`
- **Firefox ZIP:** `dist/imc-audio-router-firefox-2026.12.1.zip`

> **Packaging note (Chrome Web Store):** Never zip with `tar -C dir .` — on Windows it writes `./manifest.json`, which Chrome Web Store rejects with `"No manifest found in package"`. `build.js` passes explicit top-level entries (`fs.readdirSync(dir)`) so `manifest.json` sits directly at the ZIP root with no `./` prefix.

## Store Listing Copy

**Name:** `IMC Audio Router`

**Short Description / Summary:**
> Route individual browser tabs to any audio output device, mute tabs with one click, and remember preferred devices per site.

**Detailed Description:**
> IMC Audio Router lets you send any browser tab's sound to a specific audio output device—perfect for streamers using Voicemeeter, headphones, or multiple speakers.
>
> Key features:
> - **Per-tab audio routing:** Route multiple tabs at the same time, even to different output devices.
> - **Quick mute per tab:** Mute or unmute any tab right from the popup (synced with Chrome's tab mute).
> - **Remembered preferred devices:** Saves the last device you picked for each website and shows a one-click Route button when you visit it again.
> - **Saved-device reminders:** Optional unobtrusive reminder with a "Hide this forever" button per site, plus a toolbar badge.
> - **All-tabs overview:** View all open tabs and their routes with a "Hide default" switch to focus on routed, muted, and playing tabs.
> - **Bold tab-switch alerts:** Brief, non-blocking top-center banner when switching to a muted or non-default-routed tab.
> - **Private by design:** Zero network access, zero analytics, and no data ever leaves your browser.
>
> Note on device names: Chrome hides audio output devices and their names until you click "Show device names" once. The extension briefly requests microphone permission to unlock the list, immediately stops the microphone, and never records anything.

**Category:** `Productivity` / `Tools` (or `Accessibility`)  
**Language:** `English`

## Graphic Assets

- **Store icon (128×128 PNG):** `icons/icon128.png`
- **Firefox high-res logo (512×512 PNG):** `store-assets/logo-512x512.png`
- **Small promo tile (440×280 PNG):** `store-assets/promo-small-440x280.png`
- **Marquee promo tile (1400×560 PNG):** `store-assets/promo-marquee-1400x560.png`
- **Screenshot 1 (1280×800 PNG):** `store-assets/screenshot-1-routing-1280x800.png`
- **Screenshot 2 (1280×800 PNG):** `store-assets/screenshot-2-alerts-1280x800.png`

## Chrome Web Store — Single Purpose & Permissions Justifications

**Single purpose description:**
> Routes individual browser tabs' audio to user-selected output devices and provides per-tab mute controls.

**Permission justifications:**
- `tabCapture`: Captures the audio stream of the tab the user explicitly chooses to route so it can be played through the selected output device.
- `offscreen`: Hosts the hidden audio playback page that plays captured tab audio streams using `setSinkId()` so routing keeps running after the popup closes.
- `storage`: Stores per-domain preferred output devices, per-domain "Hide this forever" reminder choices, and the popup's "Hide default" toggle locally on the user's device.
- `activeTab`: Allows the extension to identify and capture the active tab when the user clicks the toolbar icon to open the popup.
- `tabs`: Displays open tabs' titles, domains, and mute state in the popup's "All tabs" routing list, and updates Chrome's tab mute state and toolbar badge.
- Content script (`http://*/*`, `https://*/*`): Shows the optional saved-device reminder banner (with "Hide this forever") when visiting a previously routed site, and flashes a brief non-blocking status banner when switching to a muted or non-default-routed tab.

**Remote code:** `No, I am not using remote code.`

## Privacy / Data Use Disclosures

- Does this extension collect or transmit any user data? **No.**
- Does it sell data, use it for unrelated purposes, or use it for creditworthiness? **No.**
- Network requests / analytics / tracking: **None.**
- Microphone access: Only triggered when the user explicitly clicks "Show device names" to unlock Chrome's audio output list. The track is immediately stopped; nothing is ever recorded, stored, or transmitted.
