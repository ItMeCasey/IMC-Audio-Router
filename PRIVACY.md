# Privacy Policy — IMC Audio Router

**Last updated:** December 29, 2026

IMC Audio Router does not collect, store on external servers, sell, or share any personal data.

## What is stored locally

All settings are stored strictly on your own device using your browser's built-in `storage.local` API and never leave your browser:

- Your preferred audio output device per website hostname (Chrome/Edge and Firefox).
- Whether you chose to hide the saved-device reminder or floating button for a specific hostname.
- The popup's "Hide default" toggle state (Chrome/Edge).

## Permissions

- **`tabCapture` & `offscreen` (Chrome/Edge):** Used only to route audio from a tab you explicitly choose to the output device you selected.
- **`activeTab` & `tabs` (Chrome/Edge):** Used to show open tab titles, domains, and mute state in the popup list, toggle Chrome's tab mute, and update the toolbar icon badge.
- **`storage` (Chrome/Edge & Firefox):** Used to save the local preferences listed above.
- **Microphone access (Chrome/Edge, optional one-time prompt):** Requested only if you click **"Show device names"** so Chrome will list all audio output devices and their labels. The microphone track is immediately stopped; nothing is ever recorded, stored, or transmitted.

## Network access & analytics

IMC Audio Router makes **zero network requests**, includes **no analytics or tracking**, and uses **no remote code**.

## Contact

Questions? Open an issue at https://github.com/ItMeCasey/IMC-Audio-Router/issues.
