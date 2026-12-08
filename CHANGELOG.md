# Changelog

## 0.4.0 (2026-12-08)

Changes asked for in n8n's verification review.

- Node version 2: optional settings move from the top of the form into 'Options' or 'Additional Fields': Coupon > Create (Status, Stackable, Show on Checkout), Customer Address > Get Many (Type), Email Notification > Update (Active), Order > Update Status (Adjust Stock), Subscription > Skip Renewal (Reason), and the Report settings (Group By, Currency, Months Ahead, Period, Bucket, Net Sales Only, Cohort By, Metric). Version 1 keeps the old layout, so saved workflows run as before.
- Version 2 behaviour when a moved setting is left out: Coupon > Create sends FluentCart's form defaults (active, not stackable, not shown on checkout); Order > Update Status leaves stock alone; Email Notification > Update keeps the current active state.
- File > Get Many: 'Limit' is now sent to FluentCart, which returns only 10 local files unless told otherwise.

## 0.3.2 (2026-12-08)

- Get Many: 'Limit' now pages through results 100 at a time, like 'Return All'. Before, a Limit above a list's page cap failed (for example more than 150 reviews).

## 0.3.1 (2026-12-06)

- Order, customer, subscription and product variant reads now say that money amounts are in cents, in the action name and the description, so AI agents read totals right (1000 is 10.00).

## 0.3.0 (2026-12-06)

- Covers every admin route of the free FluentCart plugin: 360 operations, up from 60.
- Order, customer, subscription and product: the remaining operations (transactions, disputes, shipping and tax quotes, bulk actions, upgrade paths, taxonomy terms, renewal invoices, and more).
- New resources: Activity, Dashboard, Email Notification, File, Integration, Lookup, Media, Module, Onboarding, Payment Method, Print Template, Product Attribute, Product Downloadable File, Product Integration, Review, Shipment, Shipping Class, Shipping Method, Shipping Setting, Shipping Zone, Storage Driver, Store Setting, Tax Class, Tax Rate, Tax Record and Tax Setting.
- Report: 22 more reports, including customer insights, locations, sources, order mix, future renewals, installments and subscription cohorts and retention.
- File and Media upload the input item's binary file.
- Shopper-only routes (checkout, cart coupons, customer portal, public shop) are left out on purpose; the README says why.

## 0.2.0 (2026-12-05)

- Order: **Create**. FluentCart prices the items (variant, quantity, optional custom price), a coupon code and a fixed discount, then saves a pending order.
- New resources on the free plugin: **Label** (Create, Get Many, Set on an order or customer), **Customer Address** (Create, Delete, Get Many, Set Primary, Update), **Product Variant** (Create, Delete, Get Many, Update) and **Report** (eleven reports for a preset or custom date range).
- A product made with Product Create can now get its first price with Product Variant Create.

## 0.1.2 (2026-12-05)

- Node, trigger and credential use FluentCart's official logo (from the FluentCart plugin's own assets) instead of a generic cart icon.

## 0.1.1 (2026-12-05)

- Releases publish through npm Trusted Publishing and staged publishing: each version waits for maintainer approval on npmjs.com. No code changes.

## 0.1.0 (2026-12-05)

- FluentCart node: Order, Customer, Product, Coupon, Subscription and License (FluentCart Pro) resources.
- FluentCart Trigger: polling for new orders, customers, subscriptions and licenses (Pro).
- FluentCart API credential: application password, plain-permalink sites, method override.
- AI agent ready: an `Output` option (Simplified, Raw, Selected Fields) on every Get and Get Many, and descriptions an agent can use on every operation and field.
- Follows the documented API with no workarounds: Customer Update no longer adds the customer ID to the body, and names are sent as entered. Known FluentCart issue reported upstream.
