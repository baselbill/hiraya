# Hiraya Kasse (preview)

Unlisted tablet till for walk-in and phone orders. Gerwin taps items, the tablet adds up the total, and he types that total into SumUp himself. This preview does not take payment, talk to SumUp, or print.

Open it at `/kasse/` after `npm run dev` or `npm run preview`. `/kasse-7a6466ec/` only redirects there. It is not linked from hiraya.ch. The passcode is a Script Property, not a value in this repo.

Menu names and prices are generated from `src/data/menu.json`, the same file the in-store board at `/menu` uses. Orders already saved on a tablet stay put: `localStorage` is per site, not per path. The home-screen icon should be added again from `/kasse/`.

## Google Sheet

The spreadsheet is **Hiraya orders**, id `1iBy05hc4RoZK7o3cN7QbzI_X6PoypJDg-Ymvk3nzLJc`. Tabs: `Orders`, `Order lines`, `Payments`, `Corrections`, `Discounts`, `Summary`.

`kasse-7a6466ec/apps-script/Code.gs` is the web app. It is not imported by the site build, so it is not published to hiraya.ch. `doPost` reads a JSON body sent as `text/plain` (no CORS preflight). The passcode and the sync key are Script Properties named `PASSCODE` and `SYNC_KEY`. They are not stored in the website. A charge, payment correction, or cancel joins an offline queue and is posted immediately, again when the browser comes online, and every 60 seconds. The top bar says "Synced" / "Synchron" or "N waiting" / "N warten". Orders are also kept in `localStorage` (`hiraya-kasse-orders-v1`).

The passcode and the sync key stay in Script Properties. `Code.gs` checks types, lengths (customer 120, note 500), numeric totals, and a maximum of 100 lines. The unit price must still match the menu. A discounted charged total is accepted when the discount, VAT and net amounts match that price. A price that is not on the menu is rejected. An order from the previous till, with no service or discount fields, is still accepted.

### Deploy

1. Open the Hiraya orders spreadsheet. Extensions → Apps Script. Or create a standalone script at script.google.com. The file already contains the spreadsheet id.
2. Replace the script with `kasse-7a6466ec/apps-script/Code.gs`.
3. Project settings → Script properties → add `PASSCODE` (longer than 4 digits) and `SYNC_KEY` (a long random string). Choose both yourself. Do not put them in this repo.
4. Run `setup` once from the editor and approve the spreadsheet permission. That writes the header rows, the Payments and Corrections tabs, and the Summary formulas.
5. Deploy → New deployment → Web app. Execute as: **Me**. Who has access: **Anyone**. Copy the web app URL (it ends in `/exec`).
6. Put that URL in `ENDPOINT_URL` in `src/kasse/config.js` if it changed. Do not copy the passcode or the sync key into the site. Redeploy the web app (new version) after any later edit to `Code.gs`, and deploy that version before shipping the site that calls it. Run `setup` again after this Phase B script: it adds `service`, `discount_chf`, `vat_chf` and `net_chf` on Orders, VAT and discount columns on Order lines, and a Discounts tab. It only rewrites header row 1. Existing data rows stay. The till that sends discounts and VAT needs this deployed script. The previous till still syncs if this script is deployed first.

### Tab `Orders`

`order_id`, `order_no`, `created_at` (ISO), `date`, `time`, `type` (blank on new orders; older rows may say `walk-in` or `phone`), `customer`, `pickup_time`, `note`, `item_count`, `total_chf`, `status` (`open`, `paid`, `cancelled`, or `refunded`), `paid_at`, `cancelled_at`, `lang`, `device`, `payment_method`, `service` (`dine-in`, `takeout`, or `delivery`), `discount_chf`, `vat_chf`, `net_chf`. A blank `type` is accepted. `walk-in` and `phone` are still accepted so older tablets keep syncing. Deploy this script before the till that leaves `type` blank.

### Tab `Payments`

Append-only. `payment_id`, `order_id`, `created_at`, `date`, `method`, `amount_chf`, `tender_chf`, `change_chf`, `device`. The first payment for an order is never overwritten.

### Tab `Corrections`

Append-only. `correction_id`, `order_id`, `created_at`, `date`, `old_method`, `new_method`, `amount_chf`, `reason`, `note`, `device`.

### Tab `Order lines`

`order_id`, `order_no`, `date`, `line_no`, `section`, `item`, `size`, `qty`, `unit_price_chf`, `line_total_chf`, `order_type`, `vat_rate`, `vat_chf`, `net_chf`, `discount_chf`, `charged_chf`. Size is the German label from the menu file. `unit_price_chf` stays the menu price. `charged_chf` is the amount after a discount. Older rows simply leave the new columns blank.

### Tab `Discounts`

`order_id`, `name`, `percent`, `amount_chf`, `scope` (`order` or `line`), `line_id`. One row per preset on the order. A later sync of the same order does not add a second copy.

### Tab `Summary`

`setup` writes two `QUERY` formulas over `Orders` (orders and sales per day, excluding cancelled; paid count and paid total per day) and one over `Order lines` (items by quantity and total).
