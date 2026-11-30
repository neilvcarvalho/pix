# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static PWA that turns a Pix key, a recipient name and optional values into a static Pix "copia e cola" code (EMV BR Code) and its QR code. Everything runs in the browser.

There is no build step, no bundler, no linter and no dependencies. The browser loads the ES modules in the repository root as they are. Keep it that way: do not add a package, a CDN script or a compile step without being asked.

Code, comments and commits are in English. The interface text, the query string parameter names and the README are in Portuguese.

## Commands

```bash
npm test                                        # all tests (node --test)
node --test test/pix.test.js                    # one file
node --test --test-name-pattern="parseAmount"   # tests matching a name
npm start                                       # serves the app on http://localhost:8000
```

## Architecture

Three modules are pure and covered by tests. `app.js` is the only one that touches the DOM, and it has no tests, so changes to it must be checked in a browser.

- `pix.js` normalizes input and assembles the payload with its CRC16. Its parsers share one convention: they return `""` when the value is absent, the normalized value when it is valid, and `null` when it is invalid. `app.js` relies on that distinction to tell "optional and empty" from "show an error".
- `qr.js` is a self-contained QR encoder (byte mode, error correction level M) that returns rows of booleans. `app.js` renders them as one SVG path.
- `history.js` reads and writes the history through a storage object passed in by the caller, which is how the tests run without a browser. It never throws.
- `app.js` wires the form to those modules.

### Flow in app.js

Every `input` event runs `update()`, which validates the form, sets the field hints and stores the Pix on screen in the `current` variable (`null` while the form is incomplete). Rendering, copying and the history all read from `current`. There is no submit step.

The page has two modes, selected by `data-mode` on `<body>` and applied in CSS through the `.edit-only` and `.view-only` classes:

- Edit mode is the default and shows the form, the result and the history.
- View mode is entered on load when the query string produces a valid Pix. It is meant for the payer who opened a link, so it shows only the result. "Editar dados" leaves it.

A Pix is saved to the history when the code or the link is copied, and when the page becomes hidden with a Pix on screen. Nothing is saved in view mode. Entries are identified by their Pix code. Entries saved by older versions lack `description`, `txid` and `city`, so code that reads them must tolerate missing properties.

The description, identifier and city fields live in a collapsed `<details>`. `revealFilledOptions()` opens it when a link or a history entry sets one of them to a non-default value, so a hidden value or a hidden error never changes the result unseen.

### Service worker

`sw.js` precaches the app shell and answers with stale-while-revalidate. Two consequences:

- A new file must be added to `ASSETS` in `sw.js`, or the app breaks offline.
- While developing, an edit shows up on the second reload, not the first.

The cache key drops the query string, because it only prefills the form.

## Verifying changes

- The reference test in `test/pix.test.js` reproduces the example from the Central Bank manual, including its CRC. A change to the payload that breaks it is a bug.
- `test/qr.test.js` pins one symbol that was confirmed with an external decoder, because the tests have no decoder. After changing `qr.js`, decode real output again: `BarcodeDetector` in a Chromium browser works, and so does OpenCV's `QRCodeDetectorAruco`. OpenCV's plain `QRCodeDetector` rejects some valid symbols and is not a reliable check.

## Deployment

GitHub Pages publishes the root of `main` at https://neil.pro/pix/. Pushing to `main` deploys.

- The app is served from a subdirectory, so every path must stay relative.
- Every file in the repository root is publicly served, including this one.
- Cloudflare sits in front of the site and caches files for up to 4 hours. Requesting a file after a push but before the Pages build finishes caches the old version. Wait for the build, or check with a cache-busting query string.

## llms.txt

`llms.txt` is the public description of the link format for AI agents. Update it in the same change whenever a query string parameter, a limit or a validation rule changes. It is intentionally not linked from the page.
