# Security

## Report a vulnerability

Please don't describe a vulnerability in a public issue or discussion.

1. Open the repository's [Security tab](https://github.com/g4m3rm1k3/upskillos/security).
2. Press **Report a vulnerability** and describe what you found and how to reproduce it. Only the maintainer sees it.

If that button isn't there, open an [issue](https://github.com/g4m3rm1k3/upskillos/issues/new/choose) saying only that you have a security report, with no details, and the maintainer will arrange a private way to send it.

You can expect a reply within 72 hours. Confirmed problems are fixed in the next release, and you are credited unless you prefer not to be.

## What is supported

The site at [upskillos.io](https://upskillos.io) and the [latest desktop release](https://github.com/g4m3rm1k3/upskillos/releases/latest). Older desktop releases don't get fixes.

## What we want to hear about

- Lesson, chat or shared content that can run code in the app's page (XSS)
- Learner code escaping a preview or sandbox
- A web page or lesson reaching files or programs through the desktop app in a way it shouldn't
- One learner being able to read or change another's data
- Data being sent somewhere this page doesn't mention
- Serious known vulnerabilities in a dependency that affect the app

Not in scope: social engineering, spam, and attacks that need the victim's unlocked computer or need them to paste code into their own console.

## What leaves your device

Lessons, labs and code run on your device, and there is no advertising or analytics. These parts do use the network:

| Part | What is sent, and where |
|---|---|
| Study chat | The app connects to public [Nostr](https://nostr.com) relay servers when it loads, even if the chat isn't opened, so that people see who is online and get @mentions. It announces a nickname (random, or the one you typed), not your account and not the lesson you have open. Everything goes through the relays: other people never connect to your browser, so they don't see your IP address, but the relay operators do. Messages you send are public and the relays may keep them. A question for Lovelace, the chat's AI, may be answered on another learner's computer. |
| Signing in (optional) | Your account, progress and other synced data are stored in Google Firebase. The rules that keep them private to you are in [firestore.rules](firestore.rules). |
| Bug reports and suggestions | Need a signed-in account. The title, description and your display name are public. A bug report also stores your email, browser and page address, which only the maintainer can read. |
| AI tutor (optional) | The built-in model runs on your device after a download. If you choose an online provider and enter your own key, your questions and the lesson context go to that provider. |
| Python packages | Most come from the app itself. A package outside that set is downloaded from the jsDelivr CDN. |
| Desktop app | Checks upskillos.io and GitHub for new pages and versions. |

## How code is isolated

- **JavaScript and HTML previews** run in `<iframe sandbox>`. Most allow scripts only. A few also have `allow-same-origin`, so they are not a security boundary: run only code you trust in them.
- **Python in the browser** is Pyodide (WebAssembly). It can't reach your files, but it isn't cut off from the page or the network.
- **The desktop app** keeps Node out of its pages (`contextIsolation` on, `nodeIntegration` off) and exposes one object, `window.openCalcDesktop`. Programs you run in it are ordinary programs with your own permissions.
