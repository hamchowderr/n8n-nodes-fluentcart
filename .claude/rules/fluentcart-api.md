---
paths: ["nodes/**", "credentials/**", "test/**", "docs/research/**"]
---
# FluentCart API facts

The facts every request has to respect. Full detail and sources: `docs/research/fluentcart-api.md`. Add each newly verified quirk to the list below, with the date and how it was verified.

- Docs: https://dev.fluentcart.com/restapi/ (source repo `WPManageNinja/fluent-cart-dev-docs`, OpenAPI per endpoint in `public/openapi/`). Trust the OpenAPI files over the hand-written `docs/api/*.md` pages, which are older.
- Auth: WordPress application password over HTTP Basic, against `{site}/wp-json/fluent-cart/v2`. The username is the WP login, not the email. Plain-permalink sites need `?rest_route=`. No namespace override exists. Credential test: `GET /address-info/countries` (UserPolicy, the lowest access check).
- Permissions: FluentCart's own (`orders/view`, `orders/manage`, `customers/view`, `coupons/manage`, `licenses/view`, …), named on each operation in `fluentcart-operations.json` (`perm`). Custom roles are FluentCart Pro; without Pro the user must be an Administrator.
- Pagination: `page` + `per_page` (max 200) in the query string. Lists are a Laravel paginator wrapped in a key named after the resource (`orders.data`, `customers.data`), except subscriptions (`data.data`).
- Money: responses are in cents (`total_amount: 10692` is 106.92). Coupon `amount` and coupon conditions are sent in store currency and converted by FluentCart. Say which one on every money field.
- Dates: FluentCart stores UTC.
- Errors: 422 with `{message, errors}` or a field → rule → message map; 403 for a missing permission; some failures arrive inside a 200 with only `message`.
- Pro operations: every operation that needs FluentCart Pro says so at the start of its description ("Requires FluentCart Pro."), and a 404 `rest_no_route` on a Pro route becomes "This operation needs FluentCart Pro". Pro modules: Licensing, Order Bumps, Roles & Permissions, plus the reports flagged in the operations file.
- Verified quirks (add each one as it is found, with the date and how it was verified):
  - 2026-12-03, live API on the test store (2.3.3 free): customers need `full_name` on create and update (first and last name come from it); Update needs the customer `id` in the body or the unchanged email fails as taken.
  - 2026-12-03, same: coupon Update replaces the whole `conditions` object; stored `min_purchase_amount` and `max_discount_amount` are cents, `max_purchase_amount` is as sent; type is stored as `percentage`.
  - 2026-12-03, same: a paid charge is `succeeded` / `charge`; refund `amount` is cents; a gateway that can't refund answers 422 `gateway_unavailable`, and `refund_info.force_local: true` records it locally.
  - 2026-12-03, same: `POST /products` creates no variation or details, and Duplicate fails on such a product. Inventory updates answer 200 with only a message when Stock Management is off.
  - 2026-12-04, live API and plugin source on 2.3.4: customer Update's "Email already exists" check only skips the record named by `id` in the body, not the URL ID (vendor bug, reported 2026-12-04 at https://wordpress.org/support/topic/rest-api-customer-update-rejects-own-email-coupon-update-wipes-conditions/ ; the node no longer sends `id`, per Chowderr's no-workarounds rule). `full_name` is required unless the store enables the First/Last name checkout fields (`CheckoutFieldsSchema::isFullNameRequired`), then `first_name` is. Coupon Update without `conditions` wipes them, and partial `conditions` reset the rest (the node keeps resending them). Cents for `min_purchase_amount` / `max_discount_amount` but not `max_purchase_amount` is deliberate in the source.
  - 2026-12-08, live API on 2.3.4: `GET /reviews` caps `per_page` at 150 (`per_page=151` → 422 `{"per_page":{"max":"Reviews per page must not exceed 150."}}`, a deliberate rule in the source). The node never sends more than 100 per page: 'Limit' pages through like 'Return All'.
  - Still to check: see `docs/research/fluentcart-api.md` §6.
