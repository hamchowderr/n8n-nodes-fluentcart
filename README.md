# n8n-nodes-fluentcart

This is an n8n community node. It lets you use [FluentCart](https://fluentcart.com/) in your n8n workflows.

FluentCart is a self-hosted e-commerce plugin for WordPress, made by WPManageNinja. This node talks to the FluentCart REST API on your own WordPress site. It is a community project, not affiliated with or endorsed by WPManageNinja.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

[Installation](#installation)
[Operations](#operations)
[Credentials](#credentials)
[Compatibility](#compatibility)
[Usage](#usage)
[Resources](#resources)
[Version history](#version-history)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation. The package name is `n8n-nodes-fluentcart`.

## Operations

**FluentCart node**

| Resource | Operations |
|---|---|
| Coupon | Create, Delete, Get, Get Many, Update |
| Customer | Create, Get, Get Many, Get Orders, Update |
| License (FluentCart Pro) | Delete, Extend Validity, Get, Get Many, Regenerate Key, Update Activation Limit, Update Status |
| Order | Change Customer, Delete, Get, Get Many, Mark as Paid, Refund, Update Status |
| Product | Create, Delete, Duplicate, Get, Get Many, Update Stock |
| Subscription | Cancel, Charge Now, Get, Get Many, Skip Renewal, Update |

Records can be picked from a searchable list, by ID, or by pasting their FluentCart admin URL (for example `https://example.com/wp-admin/admin.php?page=fluent-cart#/orders/42/view`).

**FluentCart Trigger** (polling)

- New Order
- New Customer
- New Subscription
- New License (FluentCart Pro)

The trigger checks FluentCart on the schedule you set and starts the workflow once for each new record. The first check after you activate the workflow only records where to start, so older records don't start it.

Operations marked FluentCart Pro need FluentCart Pro on your site. Without it, the node tells you so instead of failing with a 404.

## Credentials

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

## Compatibility

- n8n 2.46.1 or later.
- Built against the FluentCart REST API (`fluent-cart/v2`) as documented in November 2026. Licenses need FluentCart Pro.
- Tested with n8n-workflow 3.4.1.

## Usage

**Money.** FluentCart stores money in cents, so totals in the output are cents (`total_amount: 10692` is 106.92). The node says on each money field which unit it takes:

- Order **Refund** takes the amount in cents (2500 refunds 25.00).
- Coupon **Amount**, **Minimum Purchase** and **Maximum Discount**, and Subscription **Recurring Amount**, take store currency (10.50). FluentCart converts them.

**Behaviour worth knowing.**

- **Refund** refunds the order's latest paid transaction unless you give a transaction ID. Turn on **Cancel Subscription** to cancel the order's subscription too. If the payment gateway can't return the money (for example, a cash payment), turn on **Record Locally Only** to record the refund in FluentCart after returning the money another way.
- Customer **Create** needs a **Full Name**. FluentCart splits it into first and last name at the last space. On **Update**, a changed first or last name is sent the same way.
- **Update** for customers and coupons changes only the fields you set. FluentCart validates an update like a create and resets coupon conditions it doesn't get, so the node reads the record first and resends the values you didn't change.
- Subscription actions only need the subscription. The node looks up its parent order, which FluentCart's routes need.
- Subscription **Update** works on manual subscriptions only; FluentCart rejects it for subscriptions billed by a payment gateway.
- Product **Create** makes a draft product without a variant or price (FluentCart 2.3.3). Open it in FluentCart and set its pricing before you sell, stock or duplicate it.
- **Delete** returns `{ "deleted": true }`. Deleting a subscription order also deletes its renewals and subscriptions.

**Example workflows.**

1. *Thank new customers.* FluentCart Trigger (New Order) → IF `payment_status` is `paid` → your email or CRM node, using `customer.email` from the order.
2. *Win back cancellations.* FluentCart node, Subscription, Get Many with View **Canceled** → Coupon, Create (a 20% code, Maximum Uses per Customer 1) → send the code.
3. *Bank transfers.* A form or email trigger with the order number → Order, Get Many with Search set to the invoice number → Order, Mark as Paid with the transfer reference.
4. *Keep stock in step.* A schedule or your warehouse system → Product, Update Stock for each variant.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [FluentCart developer docs and REST API](https://dev.fluentcart.com/)
- [WordPress application passwords](https://make.wordpress.org/core/2020/11/05/application-passwords-integration-guide/)

## Version history

See [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE.md)
