# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Cartoon Lanches" — a static digital menu / ordering site for a Brazilian lanchonete (burger joint), deployed as a Netlify static site with a serverless orders API. There is no build step, no bundler, and no npm dependencies (`package.json` only sets `"type": "module"`). Each page is a single self-contained `.html` file with inline `<style>` and inline `<script>`.

## Repository layout

- `index.html` — the customer-facing digital menu (cardápio). This is the main deployed page: hero header, category nav, menu items grouped by category, cart modal, delivery/pickup/table-order flow, WhatsApp checkout, and thermal receipt printing.
- `cozinha index.html.html` — the kitchen display panel (Painel da Cozinha) that polls/reads orders and lets kitchen staff update order status. Note the doubled `.html.html` extension — this is the actual, intentional filename in this deployment (an artifact of how the site was exported to Netlify); don't "fix" it by renaming without checking how it's linked/deployed.
- `qrcodes index.html.html` — generates/display printable QR codes per table (uses `qrcodejs` from a CDN `<script>` tag) so customers can scan a table's QR code to open the menu pre-filled with `?mesa=<n>`.
- `functions/api/pedidos.js` — the orders API, written in the Cloudflare Pages Functions convention (`export async function onRequest(context)`, reading `context.env.ORDERS_DB`). It persists orders as a single JSON blob in a D1 (SQLite-compatible) table `app_state` keyed by `'pedidos'`, via `GET` (list), `POST` (append one order), `PUT` (replace the whole order list).
- `_auto_atendimento_tmp/` — an earlier, more modular iteration of the same product under the generic name "Auto Atendimento" (admin panel, split CSS/JS modules under `assets/js/modules/`, an order-tracking page `rastrear/`, and `docs/android-webview-printing.md` describing the Android print bridge contract). Treat this as reference/history, not the deployed app — the deployed pages are the root-level HTML files described above. When in doubt about which version is "live," the root-level files win.
- `android-mtpii-webview/` — a native Android app (Kotlin) that wraps the deployed site in a `WebView` and adds thermal-printer support (Bluetooth Classic or USB OTG) for an MTP-II printer. See `android-mtpii-webview/readme.md`.

## Architecture: how the pieces talk to each other

**Order data has two storage backends, chosen at runtime by `podeUsarApiPedidos()`** (checks `window.location.protocol !== 'file:'`):
- When served over `http(s)://` (i.e. actually deployed): orders go through `fetch('/api/pedidos')` to `functions/api/pedidos.js`, backed by a Cloudflare D1 database (env binding `ORDERS_DB`). All three of `index.html` (POST on checkout), `cozinha index.html.html` (GET to list, PUT to update statuses) and any admin/tracking view read/write this same central store.
- When opened directly as a local `file://` page (e.g. testing without a server): orders instead fall back to `localStorage` under key `cartoonlanches_pedidos`, entirely client-side and per-browser. This is a deliberate offline/dev fallback, not a bug — don't "simplify" it into a single code path without checking this.

**Table ordering flow**: `qrcodes index.html.html` renders one QR code per table pointing at `index.html?mesa=<n>`. `index.html`'s `detectarMesa()` reads the `mesa` query param on load, switches delivery type to `'mesa'`, and tags the resulting order with the table number so the kitchen panel can badge it accordingly (`badgeTipo()` in the kitchen page).

**Receipt printing** happens two ways from `index.html`/`cozinha index.html.html`:
1. Browser print via a popup window (`imprimirCupom()`), used when running in a normal browser.
2. Native thermal printing via a JS bridge when running inside the Android WebView wrapper. The web page calls whichever of `AndroidPrinter`/`AndroidBridge`/`WebViewBridge`/`Android` exists on `window`, trying methods `printReceipt`/`printThermalReceipt`/`imprimirComanda`/`printOrder`/`sendPrintJob(json)` in order, passing a JSON payload (documented in `_auto_atendimento_tmp/docs/android-webview-printing.md`). On the Android side, `android-mtpii-webview/.../webappbridge.kt` exposes exactly these methods and forwards to `MainActivity.handlePrintJob`, which drives `BluetoothThermalPrinter`/`UsbThermalPrinter` with ESC/POS commands.

**WhatsApp checkout**: as an alternative to backend order storage, `enviarWhatsApp()` in `index.html` builds an order summary message and opens `https://wa.me/<number>?text=...` — the fallback path for restaurants without the kitchen panel set up.

## Working in this codebase

- There is no build/lint/test tooling configured (no bundler, no test runner, no linter). Verify changes by opening the HTML file directly in a browser, or serving the repo root with any static file server for pages that depend on `/api/pedidos` or `fetch`-based cross-page communication.
- Because each page is one large inline `<style>`/`<script>` block, prefer targeted edits (`Edit` tool with unique surrounding context) over rewriting whole files.
- Shared CSS custom properties (`--red`, `--bg`, `--text`, `--radius`, etc.) are redefined per-file, not shared via a common stylesheet — when changing the visual theme, update the `:root` block in every root-level HTML file to keep them in sync.
- `functions/api/pedidos.js` requires a D1 database binding named `ORDERS_DB` to be configured wherever it's deployed; without it the endpoint returns HTTP 500. There's no local emulation config (no `wrangler.toml`) in this repo — the `file://` / `localStorage` fallback described above is the practical way to exercise the ordering flow without a live backend.
- Deployment is via Netlify (see the initial commit message "Initial commit via Netlify"), but the function itself uses the Cloudflare Pages Functions signature (`onRequest(context)` / `context.env`) rather than Netlify's function signature — be aware of this mismatch if the orders API needs to actually run; confirm with whoever manages deployment which platform is authoritative before assuming either one "just works."
