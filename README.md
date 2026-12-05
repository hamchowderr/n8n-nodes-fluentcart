<div align="center">

# 🛒 n8n-nodes-fluentcart

### Run your WordPress store from n8n: orders, customers, products, coupons, subscriptions, licenses and reports.

**An [n8n](https://n8n.io/) community node for [FluentCart](https://fluentcart.com/), the self-hosted e-commerce plugin for WordPress.** Create an order, refund it, mark a bank transfer as paid, send a win-back coupon, read last month's revenue, skip a subscription renewal or start a workflow on every new order. It talks to the FluentCart REST API on your own site, with a WordPress application password.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](#-license)
[![Status: alpha](https://img.shields.io/badge/status-alpha-orange)](#-roadmap)
[![n8n community node](https://img.shields.io/badge/n8n-community%20node-EA4B71?logo=n8n&logoColor=white)](https://docs.n8n.io/integrations/community-nodes/)
[![n8n 2.46.1+](https://img.shields.io/badge/n8n-2.46.1%2B-EA4B71)](#-compatibility)
[![FluentCart 2.3+](https://img.shields.io/badge/FluentCart-2.3%2B-6C4CF1)](https://fluentcart.com/)
[![WordPress](https://img.shields.io/badge/WordPress-application%20passwords-21759B?logo=wordpress&logoColor=white)](#-credentials)

</div>

---

> **A community project.** This node is not affiliated with or endorsed by WPManageNinja, the makers of FluentCart. [n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

**Contents:** [What it does](#-what-it-does) · [Example](#-what-a-workflow-looks-like) · [Why](#-why-this-node) · [How it works](#-how-it-works) · [Installation](#-installation) · [Operations](#-operations) · [Credentials](#-credentials) · [Compatibility](#-compatibility) · [Usage](#-usage) · [FAQ](#-faq) · [Roadmap](#-roadmap) · [Resources](#-resources) · [Version history](#-version-history)

## ⚡ What it does

Two nodes and one credential:

- **FluentCart** does things in your store: 60 operations across coupons, customers and their addresses, labels, licenses, orders, products and their variants, reports and subscriptions. It is also usable as a tool by n8n AI agents.
- **FluentCart Trigger** starts a workflow for each new order, customer, subscription or license.

Pick any record from a searchable list, by ID, or by pasting its FluentCart admin URL, such as `https://example.com/wp-admin/admin.php?page=fluent-cart#/orders/42/view`.

---

## 💬 What a workflow looks like

A bank notice comes in → the node finds the order → marks it paid.

<details>
<summary><b>"When a bank transfer arrives, mark the order paid"</b> (click to expand)</summary>

**The workflow:**

```
Email Trigger (bank notice) → FluentCart: Order › Get Many (Search = invoice no.) → FluentCart: Order › Mark as Paid
```

**Order › Get Many** with Search `INV-42` returns the order, simplified:

```json
{
  "id": 42,
  "invoice_no": "INV-42",
  "status": "on-hold",
  "payment_status": "pending",
  "total_amount": 2500,
  "currency": "USD",
  "customer_id": 7
}
```

**Order › Mark as Paid** with the transfer reference in **Payment Reference**. The order then reads:

```json
{ "id": 42, "status": "processing", "payment_status": "paid", "total_paid": 2500 }
```

Money comes back in cents: `2500` is 25.00.

</details>

> Illustrative. Fields and values depend on your store and the options you choose.

---

## 🎯 Why this node?

- **🧾 The store tasks you actually automate.** Refunds, mark as paid, status changes, coupons, subscription renewals, stock and Pro licenses, with no HTTP Request nodes to wire up.
- **🧠 It handles FluentCart's quirks for you.** Updates read the record first, so you change one field without wiping the others. Subscription actions find the parent order for you. Refunds pick the paid payment on their own.
- **💵 Clear about money.** Every money field says whether it takes cents or store currency.
- **🔐 Your site, your keys.** WordPress application passwords over HTTPS. Nothing runs through a third party.
- **⭐ Pro-aware.** Pro-only operations say so, and without FluentCart Pro you get a plain "needs FluentCart Pro" message, not a 404.
- **✅ Built to n8n's verification rules.** No runtime dependencies, strict lint, declarative routing and unit tests. Checked against a live FluentCart store.

---

## 🧠 How it works

```
          n8n workflow  ·  AI agent tool
                    │
                    ▼
   ┌──────────────────────────────────────┐
   │  FluentCart node                     │  picks the route, fills IDs,
   │  (declarative + small preSend hooks) │  reads before update, converts money
   └──────────────────┬───────────────────┘
                      │  HTTPS + Basic auth (application password)
                      ▼
   ┌──────────────────────────────────────┐
   │  WordPress  /wp-json/fluent-cart/v2  │  your site
   │  (or /?rest_route=… on plain links)  │
   └──────────────────┬───────────────────┘
                      │
                      ▼
           FluentCart: orders · customers
           products · coupons · subscriptions
           licenses (Pro)

   FluentCart Trigger ── polls newest IDs on your schedule ──▶ one run per new record
```

---

## 📦 Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation. The package name is `n8n-nodes-fluentcart`.

---

## 🧰 Operations

**FluentCart node**

| Resource | Operations |
|---|---|
| Coupon | Create, Delete, Get, Get Many, Update |
| Customer | Create, Get, Get Many, Get Orders, Update |
| Customer Address | Create, Delete, Get Many, Set Primary, Update |
| Label | Create, Get Many, Set (on an order or a customer) |
| License (FluentCart Pro) | Delete, Extend Validity, Get, Get Many, Regenerate Key, Update Activation Limit, Update Status |
| Order | Change Customer, Create, Delete, Get, Get Many, Mark as Paid, Refund, Update Status |
| Product | Create, Delete, Duplicate, Get, Get Many, Update Stock |
| Product Variant | Create, Delete, Get Many, Update |
| Report | Get Coupons, Get Customers, Get Dashboard Stats, Get Orders, Get Payment Methods, Get Product Sales, Get Refunds, Get Revenue, Get Subscription Health, Get Subscriptions, Get Top Products |
| Subscription | Cancel, Charge Now, Get, Get Many, Skip Renewal, Update |

**FluentCart Trigger** (polling)

- New Customer
- New License (FluentCart Pro)
- New Order
- New Subscription

The trigger checks FluentCart on the schedule you set and starts the workflow once for each new record. The first check after you activate the workflow only records where to start, so older records don't start it.

Operations marked FluentCart Pro need FluentCart Pro on your site.

---

## 🔑 Credentials

You need a WordPress user that can manage FluentCart and an application password for that user. Without FluentCart Pro roles, that user must be an Administrator. With Pro, a FluentCart role works if it has the permissions your workflow uses (for example `orders/view` and `orders/manage`).

1. In WordPress, go to **Users > Profile > Application Passwords**, enter a name such as `n8n` and click **Add New Application Password**. Copy the password. The site must use HTTPS.
2. In n8n, create a **FluentCart API** credential:
   - **WordPress URL**: your site address, such as `https://example.com`. A pasted `/wp-json/...` or `/wp-admin/...` address is fine; it's trimmed.
   - **Username**: the WordPress login name (not the email).
   - **Application Password**: the password from step 1.
3. Click **Test**. n8n calls FluentCart's `address-info/countries` endpoint.

Advanced settings, for sites that need them:

- **URL Style**: choose **Plain Permalinks** if the site uses plain permalinks (`?p=123`). Requests then go to `/?rest_route=/fluent-cart/v2/...`.
- **Send PUT, PATCH and DELETE as POST**: turn on if the host or a firewall blocks those methods. Requests are sent as POST with an `X-HTTP-Method-Override` header.

If the test fails with a 401 and the password is right, the server may be dropping the `Authorization` header (common on Apache). Add this line to the site's `.htaccess`:

```
SetEnvIf Authorization "(.*)" HTTP_AUTHORIZATION=$1
```

---

## 🧩 Compatibility

- n8n 2.46.1 or later.
- Built against the FluentCart REST API (`fluent-cart/v2`) as documented in November 2026.
- Checked against a live FluentCart store (free plugin, 2.3.3, then 2.3.4 for the 0.2.0 resources) in December 2026. Licenses need FluentCart Pro and haven't been run against a live Pro store yet.
- Tested with n8n-workflow 3.4.1.

---

## 🛠️ Usage

**Money.** FluentCart stores money in cents, so totals in the output are cents (`total_amount: 10692` is 106.92). The node says on each money field which unit it takes:

- Order **Refund** takes the amount in cents (2500 refunds 25.00).
- Order **Create** takes a **Custom Unit Price** in cents, but its **Discount** in store currency (5 takes 5.00 off), as FluentCart does.
- Product Variant **Price** and **Compare-At Price** are in cents (1999 is 19.99).
- Reports differ: each report's description says whether its amounts are in cents or in store currency.
- Coupon **Amount**, **Minimum Purchase** and **Maximum Discount**, and Subscription **Recurring Amount**, take store currency (10.50). FluentCart converts them.

**Output.** Operations that return records have an **Output** option. **Simplified** (the default) keeps the 10 most useful fields, **Raw** returns everything FluentCart sends, and **Selected Fields** returns the ID plus the fields you pick. Keep AI agents on Simplified or Selected Fields so they don't drown in data.

**Behaviour worth knowing.**

- **Refund** refunds the order's latest paid transaction unless you give a transaction ID. Turn on **Cancel Subscription** to cancel the order's subscription too. If the payment gateway can't return the money (for example, a cash payment), turn on **Record Locally Only** to record the refund in FluentCart after returning the money another way.
- Customer names follow your store's checkout fields. By default FluentCart asks for a **Full Name** and splits it into first and last name at the last space. If you turned on the First Name and Last Name checkout fields, send **First Name** (and **Last Name**) instead.
- Customer **Update** keeps the email when you don't set one. Known FluentCart issue (2.3.4): an update that keeps the customer's email fails with "Email already exists", so for now include a new email. It is [reported to FluentCart](https://wordpress.org/support/topic/rest-api-customer-update-rejects-own-email-coupon-update-wipes-conditions/), and the node follows their API as documented.
- Coupon **Update** changes only the fields you set. FluentCart resets every coupon condition an update doesn't send, so the node reads the coupon first and resends its conditions with your changes on top.
- Subscription actions only need the subscription. The node looks up its parent order, which FluentCart's routes need.
- Subscription **Update** works on manual subscriptions only; FluentCart rejects it for subscriptions billed by a payment gateway. **Charge Now** only works when a renewal is due.
- Order **Create** works like FluentCart's own Create Order screen: FluentCart prices the items (with the coupon and discount), then saves the order as pending with the Cash payment method. Use **Mark as Paid** when the money arrives.
- Product **Create** makes a draft product without a variant or price (FluentCart 2.3.3). Add its first price with Product Variant **Create** before you sell, stock or duplicate it.
- Product Variant **Update** and Customer Address **Update** change only the fields you set. FluentCart replaces the whole record on update, so the node reads it first and resends the rest.
- Label **Set** replaces the labels on the order or customer; labels you leave out are removed. FluentCart has no route to rename or delete a label. **Update Stock** needs **Settings > Stock Management** turned on in FluentCart.
- **Delete** returns `{ "deleted": true }`. Deleting a subscription order also deletes its renewals and subscriptions.

**Example workflows.**

1. *Thank new customers.* FluentCart Trigger (New Order) → IF `payment_status` is `paid` → your email or CRM node, using `customer.email` from the order.
2. *Win back cancellations.* FluentCart node, Subscription, Get Many with View **Canceled** → Coupon, Create (a 20% code, Maximum Uses per Customer 1) → send the code.
3. *Bank transfers.* A form or email trigger with the order number → Order, Get Many with Search set to the invoice number → Order, Mark as Paid with the transfer reference.
4. *Keep stock in step.* A schedule or your warehouse system → Product, Update Stock for each variant.
5. *Phone and invoice orders.* A form or CRM deal → Order, Create with the customer and items → send the invoice → Order, Mark as Paid when it's settled.
6. *Monday numbers.* A schedule → Report, Get Revenue (Last 7 Days) and Get Top Products → Slack or email.

---

## ❓ FAQ

- **Do I need FluentCart Pro?** No. Everything except licenses (and the New License trigger) works on the free plugin. Pro also lets a non-admin FluentCart role use the node.
- **Why are the totals so big?** They're in cents, as FluentCart stores them. Divide by 100.
- **Does Update overwrite fields I left empty?** No. The node reads the record and resends what you didn't change.
- **Can I trigger on events other than new records?** Not yet. FluentCart's webhook integration needs FluentCart Pro, so a webhook trigger will come with the Pro features.
- **My credential test fails with 401.** Check that you used the login name, not the email, and see the `.htaccess` line under [Credentials](#-credentials).
- **Can an AI agent use it?** Yes. The FluentCart node is marked usable as a tool.

---

## 🗺️ Roadmap

- 🪝 **Webhook trigger (FluentCart Pro).** React to paid, refunded, canceled and renewed events as they happen.
- 🧩 **More Pro resources.** Order bumps, and a live check of licenses on a Pro store.
- ✅ **n8n verification.** Publish to npm with provenance, then submit for use on n8n Cloud.

---

## 🤝 Contributing

Issues and pull requests are welcome. Work is tracked with **bd (beads)**: `bd ready` shows what's next. Before a pull request, run `npm run build && npm run lint && npm test`.

Developer notes live in [`CLAUDE.md`](CLAUDE.md), [`AGENTS.md`](AGENTS.md) and [`docs/`](docs/). They cover the API research, the verified FluentCart quirks and the n8n requirement checklist. **The README is for using the node; those files are for working on it.**

---

## 🙏 Acknowledgments

- **[FluentCart](https://fluentcart.com/)** by WPManageNinja, and its [developer docs and OpenAPI files](https://dev.fluentcart.com/).
- **[n8n](https://n8n.io/)** and its [`@n8n/node-cli`](https://www.npmjs.com/package/@n8n/node-cli) toolchain.
- **[WordPress](https://wordpress.org/)** application passwords, which make the authentication simple.

---

## 📚 Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [FluentCart developer docs and REST API](https://dev.fluentcart.com/restapi/)
- [WordPress application passwords](https://make.wordpress.org/core/2020/11/05/application-passwords-integration-guide/)

---

## 🕓 Version history

See [CHANGELOG.md](CHANGELOG.md).

---

## 📜 License

**MIT.** See [LICENSE.md](LICENSE.md). Made by [Otaku Solutions](https://otakusolutions.io).
