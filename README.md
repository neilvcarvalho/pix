# Gerador de Pix

A static web app that generates a Pix "copia e cola" code and its QR code from a key, a recipient name and an optional amount.

It is available at https://neil.pro/pix/.

## Features

- Accepts CPF, CNPJ, phone, e-mail and random keys, detecting the type from what is typed.
- Optional amount, description, transaction identifier and city.
- Links with the values prefilled, which open directly on the QR code and the code to copy.
- A history of generated codes, kept on the device, to repeat common transfers.
- Installable as a PWA and usable offline.

Everything is generated in the browser. No data is sent to a server.

The app produces static Pix codes only. Due dates, interest, discounts and single-use charges require a dynamic Pix, which depends on a bank API.

## Links

A link fills the form through the query string:

```
https://neil.pro/pix/?chave=fulano%40example.com&nome=Fulano%20de%20Tal&valor=25.90
```

| Parameter | Required | Meaning |
| --- | --- | --- |
| `chave` | yes | The recipient's Pix key |
| `nome` | yes | The recipient's name, up to 25 characters |
| `valor` | no | The amount in reais, such as `25.90` or `25,90` |
| `descricao` | no | A short text for the payer |
| `identificador` | no | Up to 25 letters and digits, to recognize the payment |
| `cidade` | no | The recipient's city, `BRASILIA` by default |

When the values form a valid Pix, the link opens showing only the QR code and the code, with the form behind an "Editar dados" button. Otherwise it opens on the form with the error shown.

The link exposes the Pix key to anyone who has it.

[llms.txt](llms.txt) has the complete rules for each value. It is written for AI agents that need to build these links.

## Development

There is no build step and there are no dependencies. The browser loads the files in the repository root as they are.

Requirements: Node.js for the tests (they use the built-in test runner and were run on Node.js 24), and Python 3 for the local server (any static file server works).

```bash
npm test
```

```bash
npm start
```

`npm start` serves the app on http://localhost:8000.

The service worker answers from its cache and refreshes it in the background, so an edit shows up on the second reload.

## Code

| File | Purpose |
| --- | --- |
| `pix.js` | Normalizes the input and builds the Pix payload with its checksum |
| `qr.js` | QR code encoder |
| `history.js` | History storage |
| `app.js` | Connects the page to the modules above |
| `sw.js` | Service worker for offline use |

## Deployment

GitHub Pages publishes the root of the `main` branch. All paths are relative, so the app works from any directory of any static host.
