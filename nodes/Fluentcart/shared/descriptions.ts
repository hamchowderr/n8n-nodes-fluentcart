import type { INodeProperties } from 'n8n-workflow';

/**
 * A resource locator with a searchable list mode, an ID mode and a URL mode
 * that accepts the record's FluentCart admin URL
 * (`/wp-admin/admin.php?page=fluent-cart#/orders/42/view`). The modes are
 * written inline so the linter sees them as locator modes.
 */
function locator(
	displayName: string,
	name: string,
	searchListMethod: string,
	adminPath: string,
): INodeProperties {
	const urlRegex = `.*page=fluent-cart#/${adminPath}/([0-9]+).*`;
	return {
		displayName,
		name,
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: true,
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				placeholder: `Select a ${displayName.toLowerCase()}...`,
				typeOptions: { searchListMethod, searchable: true },
			},
			{
				displayName: 'By ID',
				name: 'id',
				type: 'string',
				placeholder: 'e.g. 42',
				validation: [
					{
						type: 'regex',
						properties: { regex: '^[0-9]+$', errorMessage: 'Enter a number, e.g. 42' },
					},
				],
			},
			{
				displayName: 'By URL',
				name: 'url',
				type: 'string',
				placeholder: `e.g. https://example.com/wp-admin/admin.php?page=fluent-cart#/${adminPath}/42`,
				extractValue: { type: 'regex', regex: urlRegex },
				validation: [
					{
						type: 'regex',
						properties: {
							regex: urlRegex,
							errorMessage: `Enter the ${displayName.toLowerCase()}'s FluentCart admin URL`,
						},
					},
				],
			},
		],
	};
}

export const orderLocator = locator('Order', 'orderId', 'searchOrders', 'orders');
export const customerLocator = locator('Customer', 'customerId', 'searchCustomers', 'customers');
export const productLocator = locator('Product', 'productId', 'searchProducts', 'products');
export const couponLocator = locator('Coupon', 'couponId', 'searchCoupons', 'coupons');
export const subscriptionLocator = locator(
	'Subscription',
	'subscriptionId',
	'searchSubscriptions',
	'subscriptions',
);
export const licenseLocator = locator('License', 'licenseId', 'searchLicenses', 'licenses');

/** Fields kept by 'Simplify' for orders: the ten most used, most used first. */
export const ORDER_SIMPLE_FIELDS = [
	'id',
	'invoice_no',
	'status',
	'payment_status',
	'customer_id',
	'currency',
	'total_amount',
	'total_paid',
	'payment_method',
	'created_at',
];

export const CUSTOMER_SIMPLE_FIELDS = [
	'id',
	'email',
	'first_name',
	'last_name',
	'status',
	'country',
	'purchase_count',
	'ltv',
	'user_id',
	'created_at',
];

export const PRODUCT_SIMPLE_FIELDS = [
	'ID',
	'post_title',
	'post_status',
	'post_name',
	'post_excerpt',
	'view_url',
	'edit_url',
	'detail',
	'post_date',
	'post_modified',
];

export const COUPON_SIMPLE_FIELDS = [
	'id',
	'title',
	'code',
	'type',
	'amount',
	'status',
	'use_count',
	'start_date',
	'end_date',
	'created_at',
];

export const SUBSCRIPTION_SIMPLE_FIELDS = [
	'id',
	'status',
	'item_name',
	'customer_id',
	'parent_order_id',
	'billing_interval',
	'recurring_amount',
	'bill_count',
	'next_billing_date',
	'created_at',
];

export const LICENSE_SIMPLE_FIELDS = [
	'id',
	'license_key',
	'status',
	'customer_id',
	'product_id',
	'limit',
	'activation_count',
	'expiration_date',
	'order_id',
	'created_at',
];

export const yesNoOptions = [
	{ name: 'No', value: 'no' },
	{ name: 'Yes', value: 'yes' },
];
