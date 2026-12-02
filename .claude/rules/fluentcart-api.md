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
  - none yet; see `docs/research/fluentcart-api.md` §6 for what still needs a live site.
