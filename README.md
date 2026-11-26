



<div align="center">

<img src="docs/icon.png" width="72" alt="Ampersand Authenticator icon">

# Ampersand Authenticator

**Your 2FA codes — on your PC. Offline, private, in the browser.**

A two-factor authenticator like Google Authenticator or Microsoft Authenticator, but as a tiny web app that runs locally.
No account, no server, no tracking, no build step — open `index.html` and go.

[![License: MIT](https://img.shields.io/badge/license-MIT-2f5bd3.svg)](LICENSE)
![No build](https://img.shields.io/badge/build-none%20needed-5ccf8b.svg)
![Offline](https://img.shields.io/badge/works-offline-7a9bff.svg)
![Languages](https://img.shields.io/badge/i18n-EN%20%C2%B7%20UK%20%C2%B7%20RU-9098aa.svg)

<a href="docs/brag.mp4"><img src="docs/brag.jpg" width="820" alt="Watch the 20-second demo"></a>](https://github.com/user-attachments/assets/803671f0-3d36-45ae-915e-1efd02de0d38)

<sub>▶ Click the image to watch the 20-second demo</sub>

</div>

---

## 👋 Welcome

Hi! Thanks for stopping by.

Most authenticators live only on your phone. That's fine until the phone is in another room, the battery is dead,
or you just want a second copy you actually control. **Ampersand Authenticator** keeps your one-time codes on your computer,
reads Google Authenticator's export QR straight from your webcam, and never sends a single byte anywhere.

It's plain HTML + JavaScript — easy to read, easy to audit, easy to fork. Have a look around, open an issue, or send a pull request. 🙌

## ✨ Features

- **TOTP and HOTP** codes (RFC 6238 / RFC 4226): SHA-1, SHA-256, SHA-512, 6–8 digits, any period — computed with the browser's WebCrypto.
- **Click to copy**, the next code shows up in the last seconds, live countdown rings.
- **Import from Google Authenticator** — show its *Transfer accounts* QR to your **webcam**, several QR codes in a row.
- **Import anything else**: `Ctrl+V` a QR screenshot, drag & drop images or files, paste `otpauth://` links,
  Google `otpauth-migration://` links, Aegis and 2FAS JSON, or this app's own backup.
- **Export**: encrypted `.json` backup, QR codes for Google Authenticator (batched), a per-account QR for Microsoft Authenticator
  or any other app, and a plain `otpauth://` list.
- **Password-protected vault** — AES-256-GCM with a PBKDF2-SHA256 key (310k iterations), optional auto-lock.
- **Drag to sort**, search with `/`, duplicate detection on import.
- **English, Українська, Русский** — picked from your browser, switchable any time.
- **Works fully offline** — the two QR libraries are vendored in `lib/`.

<p align="center">
  <img src="docs/codes.jpg" width="49%" alt="Account list with live codes">
  <img src="docs/import.jpg" width="49%" alt="Importing Google Authenticator export with the webcam">
</p>

## 🚀 Quick start

1. Download the repository (**Code → Download ZIP**) or clone it.
2. Open `index.html` in Chrome, Edge or Firefox. That's it.

> **Tip — make it feel like an app.** Create a desktop shortcut that opens it in its own window:
>
> ```
> "C:\Program Files\Google\Chrome\Application\chrome.exe" --app="file:///C:/path/to/index.html"
> ```

You can also host the folder on any static host (GitHub Pages works) — everything still stays in the visitor's browser.

## 📲 Moving from Google Authenticator

Google Authenticator exports **only as QR codes** (and blocks screenshots of that screen on Android), so:

1. On the phone: **⋮ → Transfer accounts → Export accounts**, pick the accounts.
2. Here: **Import → 📷 Scan with camera**, allow camera access.
3. Hold the phone up to the webcam. With several QR codes, just swipe through them — each one is picked up automatically.
4. Press **Import**.

No webcam? Take a photo of the QR with another phone and drop it into the window.

**Microsoft Authenticator** has no export at all. Move accounts here through the services' original QR codes,
and back to Microsoft Authenticator via the **QR** button on each account.

## 🔐 Security model

| | |
|---|---|
| Where data lives | `localStorage` of the page, on this device only |
| Encryption | Optional password → PBKDF2-SHA256 (310 000 iterations) → AES-256-GCM. The password is never stored. |
| Network | None. Libraries are local; a public CDN is only a fallback if `lib/` is missing. |
| Camera | Used only while scanning; frames are processed in memory and never stored or sent. |
| Backups | Exported files contain your secrets — protect them with a password. |

<p align="center"><img src="docs/lock.jpg" width="70%" alt="Locked vault, interface in three languages"></p>

Lose the password and the vault cannot be recovered — by you or anyone else. Keep an encrypted backup and the recovery codes of your services.

## 📦 Supported formats

| Format | Import | Export |
|---|:---:|:---:|
| `otpauth://totp` / `otpauth://hotp` links | ✅ | ✅ |
| Google Authenticator (`otpauth-migration://`, QR) | ✅ webcam, screenshot, link | ✅ QR, batched |
| Microsoft Authenticator | ✅ via service QR codes | ✅ per-account QR |
| Ampersand backup `.json` (plain or encrypted) | ✅ | ✅ |
| Aegis `.json` (unencrypted) | ✅ | — |
| 2FAS `.2fas` / `.json` | ✅ | — |

## 🗂 Project structure

```
index.html        UI markup (all strings localized via data-i18n)
app.css           Styles, light and dark theme
js/i18n.js        EN / UK / RU dictionaries (the key is the English text)
js/otp.js         Base32, HOTP/TOTP, otpauth:// parse and build
js/migration.js   Google Authenticator migration protobuf: decode + encode
js/vault.js       Storage and password encryption
js/app.js         Screens, import/export, webcam scanning, drag & drop
lib/              jsQR (Apache-2.0) and qrcode-generator (MIT)
privacy.html      Privacy Policy (EN / UK / RU)
terms.html        Terms of Use (EN / UK / RU)
```

## 🤝 Contributing

Issues and pull requests are welcome. Keep it dependency-free and offline-first; new UI strings go into `js/i18n.js` for all three languages.

## 📄 License

[MIT](LICENSE) © 2026 Ampersand IT. Bundled: [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT).

[Privacy Policy](privacy.html) · [Terms of Use](terms.html) · A product by [Ampersand IT](https://ampersand-it.com/)

Google Authenticator, Microsoft Authenticator, Aegis and 2FAS are trademarks of their respective owners; this project is not affiliated with them.
