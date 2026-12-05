# Changelog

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
