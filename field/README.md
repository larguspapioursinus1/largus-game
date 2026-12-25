# Largus Field

Installable web app for field visits: show a contact card, take someone's details, keep notes with speech, sound and photos, and open it from the notification panel.

- **Data:** IndexedDB on the phone only. No server, no accounts, no keys. The Speak button uses Chrome's speech service (Google).
- **Hosting:** any static HTTPS host. On GitHub Pages: Settings > Pages > Deploy from a branch > main, / (root).
- **Release:** change `V` in `sw.js` on every release, or phones keep the old files.
- **Limits:** a web app cannot add its own Quick Settings tile, record in the background, or send a timed alert while closed. Reminders go through the calendar.
- **Test:** `python3 -m http.server 8000`, then open http://localhost:8000.

QR code: qrcode-generator 1.4.4, Copyright (c) 2009 Kazuhiko Arase, MIT licence.
