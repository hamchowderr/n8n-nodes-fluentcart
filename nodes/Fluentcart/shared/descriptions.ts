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
		description: `The ${displayName.toLowerCase()} to use. Pick it from the list, enter its numeric ID, or paste its FluentCart admin URL.`,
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

/*
 * Every top-level field each record can return, for 'Output' > 'Selected
 * Fields'. Read from a live FluentCart 2.3.3 store on 2026-12-04 (licenses
 * from the vendor OpenAPI example, as the test store has no Pro).
 */
export const ORDER_ALL_FIELDS = [
	'activities',
	'applied_coupons',
	'billing_address',
	'business_info',
	'children',
	'completed_at',
	'config',
	'coupon_discount_total',
	'created_at',
	'currency',
	'custom_checkout_url',
	'customer',
	'customer_id',
	'discount_tax',
	'fee_total',
	'fulfillment_type',
	'id',
	'invoice_no',
	'ip_address',
	'labels',
	'manual_discount_total',
	'mode',
	'note',
	'order_addresses',
	'order_items',
	'parent_id',
	'parent_order',
	'payment_method',
	'payment_method_title',
	'payment_status',
	'rate',
	'receipt_number',
	'receipt_url',
	'refunded_at',
	'shipments',
	'shipping_address',
	'shipping_status',
	'shipping_tax',
	'shipping_total',
	'status',
	'subscriptions',
	'subtotal',
	'tax_behavior',
	'tax_total',
	'total_amount',
	'total_paid',
	'total_refund',
	'transactions',
	'type',
	'updated_at',
	'uuid',
];

export const CUSTOMER_ALL_FIELDS = [
	'aov',
	'city',
	'contact_id',
	'country',
	'country_name',
	'created_at',
	'email',
	'first_name',
	'first_purchase_date',
	'formatted_address',
	'full_name',
	'id',
	'last_name',
	'last_purchase_date',
	'ltv',
	'notes',
	'photo',
	'postcode',
	'purchase_count',
	'purchase_value',
	'state',
	'status',
	'updated_at',
	'user_id',
	'user_link',
	'uuid',
];

export const PRODUCT_ALL_FIELDS = [
	'comment_status',
	'detail',
	'edit_url',
	'guid',
	'ID',
	'ping_status',
	'post_content',
	'post_date',
	'post_date_gmt',
	'post_excerpt',
	'post_modified',
	'post_modified_gmt',
	'post_name',
	'post_status',
	'post_title',
	'post_type',
	'thumbnail',
	'view_url',
];

export const COUPON_ALL_FIELDS = [
	'amount',
	'code',
	'conditions',
	'created_at',
	'end_date',
	'id',
	'notes',
	'priority',
	'show_on_checkout',
	'stackable',
	'start_date',
	'status',
	'title',
	'type',
	'updated_at',
	'use_count',
];

export const SUBSCRIPTION_ALL_FIELDS = [
	'activities',
	'bill_count',
	'bill_times',
	'billing_address',
	'billing_interval',
	'canceled_at',
	'collection_method',
	'config',
	'created_at',
	'currency',
	'customer',
	'customer_id',
	'expire_at',
	'id',
	'item_name',
	'meta',
	'next_billing_date',
	'order',
	'parent_order_id',
	'payment_method_title',
	'product_id',
	'quantity',
	'recurring_amount',
	'recurring_tax_total',
	'recurring_total',
	'related_orders',
	'shipping_address',
	'signup_fee',
	'status',
	'transactions',
	'trial_days',
	'trial_ends_at',
	'updated_at',
	'url',
	'uuid',
	'variation_id',
	'vendor_customer_id',
	'vendor_subscription_id',
];

export const LICENSE_ALL_FIELDS = [
	'activation_count',
	'config',
	'created_at',
	'customer',
	'customer_id',
	'expiration_date',
	'id',
	'labels',
	'license_key',
	'limit',
	'order_id',
	'product_id',
	'product_variant',
	'status',
	'subscription_id',
	'updated_at',
	'variation_id',
];
