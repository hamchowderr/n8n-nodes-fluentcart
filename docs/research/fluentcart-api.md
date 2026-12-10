# FluentCart REST API: build contract for `n8n-nodes-fluentcart`

Researched 2026-12-02 from the vendor's docs repo. Nothing here is verified on a live store yet; §6 lists what has to be.

## 0. Sources

| Tag | Source | Notes |
|---|---|---|
| [SPEC] | `github.com/WPManageNinja/fluent-cart-dev-docs`, `public/openapi/<module>/<operation>.json`, commit `c1ad093` (2026-11-23) | One OpenAPI 3 file per operation, 449 operations. Source of truth. Extracted into `fluentcart-operations.json` (fields: `g` module, `id` operationId, `m` method, `p` path, `t` title, `d` first line of the description, `perm` FluentCart permission, `pro`, `params` as `in:name*(type|enum)`, `body` and `resp` as key outlines, `codes`). |
| [DOCS] | Same repo, `docs/api/*.md`, `docs/modules/*.md`, `docs/database/schema.md` | Hand-written. Older than the spec in places (e.g. `docs/api/index.md` still says `fluent-cart/v1`). Used for which modules are Pro and for column enums. |
| [PACK] | Chowderr's "WPManageNinja n8n Nodes" reference pack (2026-11-30), §2 to §5 | Shared WPFluent rules and the build order. |
| [TPL] | `otaku-solutions/n8n-nodes-fluentcrm` | The template: credential, request layer, error mapper, paginator, polling trigger, checklist. |

To refresh: clone the docs repo, run the extractor again (it lives in the FluentCart thread's history; it reads every file under `public/openapi/`, keeps the fields above and flags Pro from "Requires FluentCart Pro" plus the Licensing, Order Bumps and Roles & Permissions modules), and diff the JSON.

## 1. Connection and auth

- Base: `https://{site}/wp-json/fluent-cart/v2`. [SPEC servers] No constant to change the namespace was found in the docs.
- Auth: WordPress application password over HTTP Basic. The username is the WP login. HTTPS required by WordPress for application passwords. Cookie + nonce works only inside wp-admin. The docs mention OAuth through third-party WordPress plugins; not offered (F7: WordPress has no OAuth of its own). [DOCS api/authentication.md]
- Plain permalinks: `/?rest_route=/fluent-cart/v2/...`. Method override: PUT/PATCH/DELETE as POST with `X-HTTP-Method-Override` (WPFluent). [PACK §2] Both come from the template credential.
- Credential test: `GET /address-info/countries`, access policy `UserPolicy`, the lowest check in the spec, and it proves FluentCart is active (route exists). [SPEC dashboard/get-countries] Alternative if UserPolicy turns out to need more: `GET /dashboard/stats` (`dashboard_stats/view`).
- Permissions: FluentCart's own, per operation (`orders/view`, `orders/manage`, `orders/manage_statuses`, `orders/can_refund`, `orders/delete`, `customers/view|manage|delete`, `products/view|create|edit|delete`, `coupons/view|manage|delete`, `subscriptions/view|manage`, `licenses/view|manage|delete`, `reports/view`, `store/settings`, `is_super_admin`, …). 127 operations name none. Custom roles (Shop Manager, Product Manager, Order Manager …) are FluentCart Pro. [SPEC, DOCS roles-permissions.md]

## 2. Shapes every request shares

- Pagination: `page` and `per_page` (default 10, max 200) in the query. Lists are a Laravel paginator (`total`, `per_page`, `current_page`, `last_page`, `data`, links) inside a key named after the resource: `orders`, `customers`, `products`, `coupons`, `licenses`. Exception: subscriptions use `data` (so records are at `data.data`). [SPEC list-*]
- Sorting: `sort_by` (a fillable column) and `sort_type` (`asc`/`desc`). Tabs: `active_view`. Free text: `search` (orders also accept operator syntax such as `id > 5`). Advanced filters (`filter_type=advanced`, `advanced_filters` JSON) need Pro. [SPEC list-orders]
- Money: integers in cents in every response and in refund amounts. Coupon `amount` (fixed type) and coupon condition amounts are sent in store currency and FluentCart converts them. [SPEC create-coupon, refund-order]
- Dates: UTC. [PACK §2]
- Errors: 401 bad credentials, 403 missing permission (WordPress `{code, message, data:{status}}`), 422 validation (`{message, errors}` or a field → rule → message map), 404 `rest_no_route` when a route isn't registered (Pro off). Some operations answer a failure with 200 and only `message`. All handled by `shared/errors.ts`. [SPEC responses, PACK §2]
- Records: products are WordPress posts (`ID`, `post_title`, `post_status` …) with a `detail` object and `variants`; everything else has a lowercase `id`.

## 3. Resource → operation map

Module sizes (operations, of which Pro): products 63, reports 54 (21), settings 39, orders 34, tax 27, licensing 26 (26), dashboard 22, shipping 19, subscriptions 19, customers 18, customer-profile 18, email-notification 15, labels-attributes 15, integration 12, coupons 12, pdf-templates 11, data-export 8, checkout 7, roles-permissions 7 (7), inventory 6, files 5, order-bumps 5 (5), saved-views 4, public-shop 3. Total 449, 61 Pro.

`customer-profile`, `checkout` and `public-shop` are the shopper-facing API (the logged-in customer's own orders, cart and checkout). They act as the WordPress user in the credential, so they don't fit a store-automation node and are left out. Settings, tax, shipping, PDF templates and email notifications are store configuration; left out of the MVP.

MVP (one beads issue per resource; the issue lists the exact fields):

| Resource | Operation | Request | Notes |
|---|---|---|---|
| Order | Get | `GET /orders/{order_id}` | `order` |
| | Get Many | `GET /orders` | `orders.data`; search, View (`active_view`), sort |
| | Delete | `DELETE /orders/{order_id}` | also deletes renewals and subscriptions of a subscription order |
| | Update Status | `PUT /orders/{order}/statuses` | `action` `change_order_status` (`completed`, `processing`, `on-hold`, `canceled`) or `change_shipping_status` (`unshipped`, `shipped`, `delivered`, `unshippable`), `manage_stock` |
| | Mark as Paid | `POST /orders/{order}/mark-as-paid` | payment method, reference, note |
| | Refund | `POST /orders/{order_id}/refund` | `refund_info: {transaction_id, amount (cents), cancelSubscription: "true"}`; transaction picked from the order |
| | Change Customer | `POST /orders/{order_id}/change-customer` | `customer_id` |
| Customer | Create | `POST /customers` | `email` required |
| | Get | `GET /customers/{customerId}` | `customer` |
| | Get Many | `GET /customers` | `customers.data` |
| | Update | `PUT /customers/{customerId}` | `email` required on every update: keep the current one |
| | Get Orders | `GET /customers/{customerId}/orders` | `orders.data` |
| Product | Create | `POST /products` | `post_title`, `post_status`, `detail.fulfillment_type`; creates a default variant |
| | Delete | `DELETE /products/{product}` | |
| | Duplicate | `POST /products/{productId}/duplicate` | |
| | Get | `GET /products/{product}` | `product` |
| | Get Many | `GET /products` | `products.data`; View (`active_view`) |
| | Update Stock | `PUT /products/{postId}/update-inventory/{variantId}` | `total_stock`, `available` |
| Coupon | Create, Get, Get Many, Update, Delete | `/coupons`, `/coupons/{id}` | `coupon` / `coupons.data`; Update needs title, code, type, amount, status, stackable and show_on_checkout every time: read and merge |
| Subscription | Get | `GET /subscriptions/{subscriptionOrderId}` | `subscription` |
| | Get Many | `GET /subscriptions` | `data.data`; View (`active`, `pending`, `intended`, `paused`, `trialing`, `canceled`, `failing`, `expiring`, `expired`) |
| | Cancel, Update, Skip Renewal, Charge Now | `PUT …/cancel`, `PUT …/update`, `POST …/skip-renewal`, `POST …/charge-now` under `/orders/{order}/subscriptions/{subscription}` | `{order}` is the subscription's `parent_order_id`, read first (`fillFromRecord`). Cancel needs `cancel_reason`. Update needs `status` (kept) and only works on manual subscriptions; `recurring_total` is in store currency, not cents. Pause, Resume and Reactivate are registered but answer "Not available yet" (spec), so they are left out |
| License (Pro) | Get | `GET /licensing/licenses/{id}` | `license` |
| | Get Many | `GET /licensing/licenses` | `licenses.data`; View (`active`, `expired`, `disabled`, `inactive`) |
| | Update Status | `POST /licensing/licenses/{id}/update_status` | `status` |
| | Update Limit | `POST /licensing/licenses/{id}/update_limit` | `limit` |
| | Extend Validity | `POST /licensing/licenses/{id}/extend-validity` | `expiration_date` |
| | Regenerate Key | `POST /licensing/licenses/{id}/regenerate-key` | |
| | Delete | `DELETE /licensing/licenses/{id}/delete` | |
| Trigger | New Order, New Customer, New Subscription; New License (Pro) | the list endpoints, `sort_by=id`, `sort_type=desc` | polling by highest ID seen |

Later (separate issues): Order Create (`POST /orders` takes full line items; needs a design), customer addresses, product variants and pricing, labels, inventory, order bumps (Pro), reports, integration feeds, the webhook trigger.

## 4. Gotchas

- Subscription actions are addressed through the parent order (`/orders/{order}/subscriptions/{id}/…`) while Get uses `/subscriptions/{id}`. The node asks only for the subscription and reads its `parent_order_id`.
- Coupon and customer updates are validated like creates (required fields on every update). Read the current record and merge, so Update changes only what the user set (`keepCurrentValue`).
- `GET /orders/{order}/transactions` is documented with the same response as Get Order; the transactions are in `order.transactions`. Refund needs a transaction ID: the node takes it from the order's latest paid transaction unless the user gives one (unverified, §6).
- Refund `amount` is in cents and `cancelSubscription` is the string `"true"`, not a boolean.
- `docs/api/*.md` are older than the spec: they show `/wp-json/fluent-cart/v1` and fields that the spec no longer has.
- Products: the `product` ID is the WordPress post ID (`ID`, uppercase). Variants have their own `id`.

## 5. Trigger

FluentCart has a "Webhook" integration feed (global feeds API, `POST /integration/global-feeds/settings` with `integration_name`), but the request body for a webhook feed, the events it fires and whether it signs requests are not in the spec. The trigger polls: each event is a list endpoint sorted by `id` descending, the cursor is the highest ID seen. A webhook mode (self-registering through the feeds API) is its own issue once §6 is answered.

## 6. To verify on a live store (FluentCart free and Pro)

Checked on 2026-12-03 against the shared test store (nodes-lab.anypress.site, FluentCart 2.3.3 free, test mode, cash payment) with direct API calls. Each answer below is what the store did.

1. ✅ `GET /address-info/countries` answers 200 for an Administrator and 401 on a bad password. A non-admin FluentCart role needs Pro; still open.
2. ✅ `X-HTTP-Method-Override: DELETE` on a POST deleted a coupon.
3. ⬜ Admin URL format for customers, coupons, subscriptions and licenses: not checked (needs the admin UI).
4. ✅ Subscription list is `data.data` and accepts `search`. On 2026-12-04, against two manual subscriptions on Cash: Update requires `status` (the node resends the stored one) and takes `recurring_total` in store currency (`12.5` stored `1250`), plus `bill_times` and `next_billing_date`. Skip Renewal moves the next billing date by one interval. Cancel sets `canceled` and `canceled_at`. Charge Now answers 422 "There is no open renewal order to charge" when nothing is due.
5. ✅ A Cash charge from checkout (`payment_method: offline_payment`) refunds without forcing: FluentCart records it and says to return the money yourself (2026-12-04). Refund `amount` is in cents (`1000` refunded 10.00). A paid charge is `status: succeeded`, `transaction_type: charge` (not `paid` / `payment`). A gateway that can't refund (here, a charge with no gateway) answers 422 `gateway_unavailable` with `can_force_local: true`; resending with `refund_info.force_local: true` records the refund locally. The node now picks `succeeded`/`charge` and has 'Record Locally Only'.
6. ✅ Order status `completed` and shipping status `shipped` set through `PUT /orders/{id}/statuses`; a new order has shipping status `unshipped`. `canceled` set on 2026-12-04.
7. ✅ Licensing routes return 404 `rest_no_route` without Pro.
8. ⬜ Webhook feed: not checked (issue `fluentcart-99s`).
9. ❌ The spec is wrong about customers. Create and Update require `full_name` (the spec marks only `email`), and FluentCart builds `first_name` / `last_name` from it, splitting at the last space and ignoring any `first_name` / `last_name` sent. Update also requires `email`, and it reports the customer's own unchanged email as "Email already exists" unless the body carries the customer `id`. Re-checked on 2.3.4 with the plugin source (2026-12-04): `full_name` is required only while the store's First/Last name checkout fields are off (the default), otherwise `first_name` is, which matches the spec's wording. The email check skipping the record only for a body `id` is a vendor bug. Following Chowderr's no-workarounds rule, the node now sends the names as entered and no `id`; the bug was reported to FluentCart on 2026-12-04 (https://wordpress.org/support/topic/rest-api-customer-update-rejects-own-email-coupon-update-wipes-conditions/).
10. ❌ Coupons: 2.3.3 stores the type as `percentage` (not `percent`). Fixed amounts, `min_purchase_amount` and `max_discount_amount` are stored in cents; `max_purchase_amount` is stored as sent. Update replaces the whole `conditions` object and resets every condition it doesn't get, even when `conditions` is left out. The node now resends the stored conditions under the user's changes.

Also found:

- `POST /products` creates the post but no variation or product details (`variant: null, product_details: null`), although the spec says a default variation is created. Duplicate then fails on such a product with a SQL error (`min_price cannot be null`). Duplicating a store-made product works. Products made through the API need their pricing set in FluentCart; reported in the README.
- `PUT /products/{id}/update-inventory/{variant}` answers 200 with only a `message` ("Stock Management module is disabled…") when the module is off. The node's 200-with-only-message check turns it into an error. With the module on (2026-12-04) it set `total_stock` and `available` on the chosen variant.
- Change Customer and the customer's Get Orders (`orders.data`) work (2026-12-04).
- Free FluentCart's Cash gateway has no subscription support, so a subscription can't be bought with Cash at checkout; the lab's subscriptions were made as admin orders and marked paid.
- Order Create (issue `fluentcart-vdc`, 2.3.4, 2026-12-05): the admin flow is `POST /orders/price` then `POST /orders`. Price takes `customer_id`, `order_items[{id, object_id, quantity, unit_price?, has_custom_price?}]`, `applied_coupon` keyed by code (`{"CODE": {}}`) and `discount {type, value, label, action: "apply"}`; it fills `post_id` and prices from the variation and returns `quote_revision`, `total_amount` and `applied_coupons`. Create takes the same body plus `quote_revision`, `total_amount` and `applied_coupon` set to the returned `applied_coupons` (it rejects a bare code: "missing its coupon id"), re-prices, and answers `{order_id, uuid}`. Each line needs an `id` (any number unique in the order): without it a coupon answers "No applicable products in the cart". Custom `unit_price` is in cents; the manual discount `value` is a fixed amount in whole currency units (`type` is ignored; `5` took 5.00 off). Payment method is always `offline_payment`; the order is saved `on-hold` / `pending` / `unshipped`. A body `note` is ignored. Without `quote_revision` the server keeps the posted prices (`asPosted`), so a body with no prices makes a zero order.

## 7. Later resources, verified 2026-12-05 (FluentCart 2.3.4 free, nodes-lab)

- **Labels** (issue `fluentcart-56u`). `POST /labels` takes `value` (unique) and, optionally, `bind_to_type` (`Order`, `Customer`) with `bind_to_id` to attach it; it answers `{data: label}`. `GET /labels` returns every label at once (`labels`, no paging). `POST /labels/update-label-selections` takes `bind_to_type`, `bind_to_id` and `selectedLabels` (IDs) and replaces the record's labels; it answers with a message only. An order's labels come back on `GET /orders/{id}` as `selected_labels`; a customer's with `GET /customers/{id}?with[]=labels`. There is no label update or delete route.
- **Customer addresses** (issue `fluentcart-2jy`). The spec is wrong about two bodies; the plugin source and the live store agree on these:
  - Update (`PUT /customers/{id}/address`) takes the address `id` at the top level with the same fields as Create (`name`, `email`, `address_1`, `city`, `country` required), not `address: {id}` with `billing_*` / `shipping_*` fields. A field left out is cleared; leaving out `type` stores an empty type. The node reads the stored address and sends it with the user's changes.
  - Set Primary (`POST …/address/make-primary`) takes `addressId` and `type`, not `address: {id, type}`. With a wrong or empty `type` it answers 500 "Address set as primary failed." after demoting the current primary address.
  - Delete takes `address[id]` (query or body). Create stores `label` up to 15 characters; `company_name` was accepted but not returned. There is no route for one address: the node reads the customer's list.
- **Product variants** (issue `fluentcart-k0k`). Prices (`item_price`, `compare_price`) are in cents, as the plugin's own docblocks say. `POST /products/variants` takes `{variants: {post_id, variation_title, item_price, …}}` and answers `{data: variant}`; a product made with `POST /products` can be given its first variant this way. `POST /products/variants/{id}` replaces the whole row: without `id` in the body it answers 500, and SKU and stock columns left out are cleared. `GET /products/variants` needs `params[variant_ids]`, so the node lists a product's variants from `GET /products/{id}/pricing` (`product.variants`). `DELETE /products/variants/{id}` works.
- **Reports** (issue `fluentcart-gm7`). Every free report answers 200 with `params[rangeKey]` (`today`, `last_7`, `last_30`, `this_month`, `last_month`, `last_12_months`, `year_to_date`) or `params[startDate]` / `params[endDate]` (`YYYY-MM-DD`), plus `params[groupKey]` (`default`, `daily`, `monthly`, `yearly`) where listed. `all_time` gave numbers that didn't match the other ranges on the lab store (3 orders, no sales), so the node leaves it out. Units differ: revenue, order chart, payment methods, refunds, top products and subscription health are in whole currency units; product sales, customer overview and the dashboard's paid order value (`is_cents: true`) are in cents. `dashboard-stats` ignores `rangeKey` and needs both start and end dates (with only a start date every count is 0). `subscription-health` takes no dates. Each report has its own top-level keys, so the node returns the whole body as one item.
- **Product extras, variants, downloadable files, attributes, reviews** (issue `fluentcart-7ng`, verified 2026-12-06 on 2.3.4 free against plugin source and nodes-lab):
  - `POST /products/bulk-insert` and `/products/bulk-update` take at most 10 products. Insert needs `detail.variation_type` and each variant's `other_info.payment_type`; update needs `ID` and `post_status`. Prices are in cents.
  - `POST /products/{id}/update-variant-option` needs `variation_type: advanced_variations` (the Advanced Variations handler ignores anything else and the route answers 500 "Illegal data provided.") plus `product_id` and `options: [{group_id, variants: [term IDs]}]`, as the spec says.
  - `POST /products/create-dummy` answers a bare `true`. Categories are the files in the plugin's `dummies/` folder: `AdvancedVariations`, `clothing`, `electronics`, `food`, `mens-shoes`, `menswear`.
  - `related-products` `order_by` is `<date|title|price>_<asc|desc>` or `rand` (`ShopResource::parseOrderBy`).
  - Upgrade paths store only `to_variants`, `is_prorate`, `discount_amount` and `include_signup_fee`. The `title`, `description` and `slug` the spec lists are accepted and dropped (spec mismatch, not reported yet). Turning off `include_signup_fee` needs Pro.
  - `sync-downloadable-files` adds files (it never removes any) and answers with all of the product's files. Files must be uploaded first (`POST /files/upload`, multipart `file` + `name`); the stored name goes in `file_name` and `file_path`. `PUT /products/{downloadId}/update` replaces the record. The download link is signed for 7 days.
  - `sync-taxonomy-term` and `delete-taxonomy-term` answer 500 when `taxonomy` is missing.
  - Attribute groups: create stores `title`, `slug`, `settings.type` (`button`, `color`, `image`); update stores `title` and `settings` and answers `data: true`. Updating a value of a color attribute needs `settings.color`.
  - Reviews (undocumented routes): create needs `post_id`, `content`, `reviewer_name`, and `rating` 1–5 while the store requires star ratings (the default); `is_verified` must be `1`/`0`, not a boolean. Bulk actions are `approve`, `pending`, `spam`, `trash`, `delete` (at most 50 IDs).
- **Shipping and tax** (issue `fluentcart-oyb`, verified 2026-12-06 on 2.3.4 free against plugin source and nodes-lab):
  - Shipping method and class amounts are in store currency, not cents (`CartHelper` multiplies by 100). Method types are `flat_rate`, `free_shipping`, `local_pickup`; `settings.configure_rate` is `per_order`, `per_item`, `per_price` (percent) or `per_weight` (with `settings.weight_tiers`); `settings.class_aggregation` is `sum_all` or `highest_class`.
  - `PUT /shipping/methods` replaces the method: `amount`, `is_enabled`, `states` and settings left out are cleared. `PUT /shipping/zones/{id}` clears the zone's method states when the region changes. There is no route for one method; `GET /shipping/zones/{id}` includes `methods`.
  - Packages are one list saved whole (`type` `box`, `envelope`, `soft_package`). Carriers (`/shipping/carriers`, undocumented) are registered by code; the free plugin has only `manual`, which has no actions.
  - `POST /tax/configuration/countries` adds the preset rates of the listed countries (it does not replace a list). `POST /tax/configuration/settings` replaces the whole settings object. `GET /tax/rates` groups rates by region and country. `DELETE /tax/rates/country/override/{id}` takes the tax rate ID and clears its `for_shipping`.
  - EU VAT: `POST …/settings/eu-vat` takes `action` `euCrossBorderSettings` (with `eu_vat_settings.method` `oss`, `home` or `specific`), `saveCountryRegistration` or `deleteCountryRegistration` (with `country`).
- Settings (2026-12-06, live on nodes-lab 2.3.4 free and plugin source):
  - `POST /settings/modules` replaces the whole module option (`ModuleSettings::saveSettings` is `update_option`): modules left out go back to defaults. `POST /settings/store` merges the keys sent.
  - `POST /settings/confirmation` sets the store receipt page from `settings.confirmation_page_id` and clears it when that key is missing. There is no GET route for the confirmation settings, and `confirmation_type` is stored but read nowhere (default `same_page`).
  - `POST /email-notification/preview-default-template` takes a notification's `template_path` (for example `order.paid.admin`), not a name from `get-short-codes`. `enable-notification/{name}` and the storage driver `change-status` take `yes`/`no`. `send-test` digest `frequency` is `daily`, `weekly` or `monthly` (anything else becomes `daily`).
  - `POST /settings/payment-methods/test-connection` (undocumented) takes `method` and `mode` (`test`/`live`) and answers 422 when no key is saved. `/settings/mcp/enable-hub` and `/checkout-fields/save-field-order` (`section`, `order`) are undocumented too.
  - Not run live: gateway and module add-on installs, payment disconnect, PayPal token and webhook calls, MCP adapter install and hub, permissions, storage driver writes, global email settings, manual reminders and test digests (they send email), Turnstile verify.
- Integrations, files, dashboard and reports (2026-12-06, live on nodes-lab 2.3.4 free and plugin source):
  - Saving a new integration feed (`POST /integration/global-feeds/settings`, `POST /products/{id}/integrations`) answers `integration_id: null`; the new ID only shows in the feed lists. Feed `status` is `yes`/`no`. `GET /integration/global-settings?settings_key=fluentcrm` fails: FluentCRM has `disable_global_settings`.
  - Uploads (`/files/upload`, `/app/upload-attachments`, `/upload-editor-file`) are multipart with the file in `file`; `/files/upload` needs `name` (the stored name, without extension). `/app/attachments` answers 422 when the media library has no images. `/forms/search_options` only answers for `search_for=s3_bucket_list` in the free plugin.
  - `/notes/attach` replaces the order's note. `/coupons/storeCouponSettings` only stores `show_on_checkout`. `/coupons/listCoupons` returns a bare list of codes.
  - Report `rangeKey=all_time` needs a `startDate` (it keeps the sent start), so the node does not offer it. Free reports that 404 on the free plugin (Pro): customer-repeat, customer-segments, customer-value, installments/variations, payment-methods/disputes and /methods, product-comparison(-launch), product-detail, subscription-rebuys, channel-rules. `license-*` reports belong to Pro licensing. `/shipping/classes/{id}/profile` and `POST /email-notification/preview` are in the docs but not routed in 2.3.4.

## 8. List endpoints without paging, verified 2026-12-08 (FluentCart 2.3.4, nodes-lab and plugin source)

n8n's review asked whether these lists page. None take `page`; `page=2&per_page=2` returns the same full list as no query (live), and the source shows why:

| Operation | Route | Source |
|---|---|---|
| Label > Get Many | `GET /labels` | `LabelResource::get` → `getQuery()->get()` |
| Product Variant > Get Many | `GET /products/{id}/pricing` | one product with all its variants |
| Product Variant > List Across Products | `GET /products/variants` | `ProductVariationResource::get` → `whereIn(id, variant_ids)->get()` |
| Coupon > Get Codes | `GET /coupons/listCoupons` | `CouponResource::listCoupon` → active codes `pluck('code')` |
| Customer > Get Linkable Users | `GET /customers/attachable-user` | `User::query()->whereDoesntHave('customer')->get()` |
| Product > Find Subscription Variants | `GET /products/findSubscriptionVariants` | `ProductVariation::query()...->get()` |
| Media > Get Many | `GET /app/attachments` | `WP_Query` with `posts_per_page => -1` |
| File > Get Many | `GET /files` | local driver stops after `per_page` files (default 10), no offset; S3 returns all |
| Lookup > Get Filter Options | `GET /advance_filter/get-filter-options` | takes `limit` (sent by the node), no page |
