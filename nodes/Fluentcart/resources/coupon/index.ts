import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeProperties,
} from 'n8n-workflow';
import {
	COUPON_ALL_FIELDS,
	COUPON_SIMPLE_FIELDS,
	couponLocator,
	yesNoOptions,
} from '../../shared/descriptions';
import { addOperations } from '../../shared/builder';
import { getManyFields, operationRouting, outputFields } from '../../shared/routing';
import { keepCouponRequiredFields } from './hooks';

const show = (operation: string[]) => ({ resource: ['coupon'], operation });
const COUPON_PATH = '/coupons/{couponId}';

/**
 * FluentCart requires status, stackable and show_on_checkout on create. From
 * node version 2 they are optional fields, so unset ones get FluentCart's own
 * form defaults: active, not stackable, not shown on checkout.
 */
async function createDefaults(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	if ((this.getNode().typeVersion ?? 1) < 2) return requestOptions;
	return {
		...requestOptions,
		body: {
			status: 'active',
			stackable: 'no',
			show_on_checkout: 'no',
			...((requestOptions.body as IDataObject) ?? {}),
		},
	};
}

export const couponOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['coupon'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			action: 'Create coupon',
			description: 'Add a new discount code',
			routing: operationRouting({
				method: 'POST',
				path: '/coupons',
				rootProperty: 'data',
				simplifyFields: COUPON_SIMPLE_FIELDS,
				preSend: [createDefaults],
			}),
		},
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete coupon',
			description: 'Permanently remove a coupon',
			routing: operationRouting({ method: 'DELETE', path: COUPON_PATH, deleted: true }),
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get coupon',
			description: 'Retrieve a coupon with its conditions',
			routing: operationRouting({
				method: 'GET',
				path: COUPON_PATH,
				rootProperty: 'coupon',
				simplifyFields: COUPON_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many coupons',
			description: 'List or search coupons by code or title, newest first',
			routing: operationRouting({
				method: 'GET',
				path: '/coupons',
				rootProperty: 'coupons.data',
				simplifyFields: COUPON_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Update',
			value: 'update',
			action: 'Update coupon',
			description: "Change a coupon's code, discount, dates or conditions",
			routing: operationRouting({
				method: 'PUT',
				path: COUPON_PATH,
				rootProperty: 'data',
				simplifyFields: COUPON_SIMPLE_FIELDS,
				preSend: [keepCouponRequiredFields],
			}),
		},
	],
	default: 'create',
};

const typeOptions = [
	{ name: 'Buy X Get Y', value: 'buy_x_get_y' },
	{ name: 'Fixed Amount', value: 'fixed' },
	{ name: 'Free Shipping', value: 'free_shipping' },
	{ name: 'Percentage', value: 'percentage' },
];

const statusOptions = [
	{ name: 'Active', value: 'active' },
	{ name: 'Disabled', value: 'disabled' },
	{ name: 'Expired', value: 'expired' },
	{ name: 'Scheduled', value: 'scheduled' },
];

const AMOUNT_DESCRIPTION =
	'For a percentage coupon, 0 to 100. For a fixed amount, the amount in store currency (e.g. 10.50); FluentCart stores it in cents.';

const body = (property: string) => ({ send: { type: 'body' as const, property } });

const conditions: INodeProperties = {
	displayName: 'Conditions',
	name: 'conditions',
	type: 'collection',
	placeholder: 'Add Condition',
	default: {},
	options: [
		{
			displayName: 'Apply to Each Unit',
			name: 'applyToQuantity',
			type: 'options',
			options: yesNoOptions,
			default: 'no',
			description: 'Whether the discount is applied once per unit instead of once per line',
			routing: body('conditions.apply_to_quantity'),
		},
		{
			displayName: 'Apply to Whole Cart',
			name: 'applyToWholeCart',
			description:
				'Whether the discount applies to the whole cart or only to the matching products',
			type: 'options',
			options: yesNoOptions,
			default: 'yes',
			routing: body('conditions.apply_to_whole_cart'),
		},
		{
			displayName: 'Customer Emails',
			name: 'emailRestrictions',
			type: 'string',
			default: '',
			placeholder: 'e.g. nathan@example.com',
			description: 'Only these customers can use the coupon',
			routing: body('conditions.email_restrictions'),
		},
		{
			displayName: 'Excluded Product IDs',
			name: 'excludedProducts',
			type: 'string',
			default: '',
			placeholder: 'e.g. 123, 124',
			description: 'Comma-separated product IDs the coupon never applies to',
			routing: {
				send: {
					type: 'body',
					property: 'conditions.excluded_products',
					value: '={{ $value.split(",").map(v => Number(v.trim())).filter(Boolean) }}',
				},
			},
		},
		{
			displayName: 'Included Product IDs',
			name: 'includedProducts',
			type: 'string',
			default: '',
			placeholder: 'e.g. 123, 124',
			description: 'Comma-separated product IDs the coupon is limited to',
			routing: {
				send: {
					type: 'body',
					property: 'conditions.included_products',
					value: '={{ $value.split(",").map(v => Number(v.trim())).filter(Boolean) }}',
				},
			},
		},
		{
			displayName: 'Maximum Discount',
			name: 'maxDiscountAmount',
			type: 'number',
			default: 0,
			typeOptions: { minValue: 0, numberPrecision: 2 },
			description: 'Cap on the discount, in store currency. 0 means no cap.',
			routing: body('conditions.max_discount_amount'),
		},
		{
			displayName: 'Maximum Uses',
			name: 'maxUses',
			type: 'number',
			default: 0,
			typeOptions: { minValue: 0 },
			description: 'Total uses across all customers. 0 means unlimited.',
			routing: body('conditions.max_uses'),
		},
		{
			displayName: 'Maximum Uses per Customer',
			name: 'maxPerCustomer',
			type: 'number',
			default: 0,
			typeOptions: { minValue: 0 },
			description: 'Must not be more than Maximum Uses. 0 means unlimited.',
			routing: body('conditions.max_per_customer'),
		},
		{
			displayName: 'Minimum Purchase',
			name: 'minPurchaseAmount',
			type: 'number',
			default: 0,
			typeOptions: { minValue: 0, numberPrecision: 2 },
			description: 'Smallest cart total the coupon works on, in store currency',
			routing: body('conditions.min_purchase_amount'),
		},
		{
			displayName: 'Renewals',
			name: 'isRecurring',
			type: 'options',
			options: yesNoOptions,
			default: 'no',
			description: 'Whether the discount also applies to subscription renewals',
			routing: body('conditions.is_recurring'),
		},
	],
};

const dates: INodeProperties[] = [
	{
		displayName: 'End Date',
		name: 'endDate',
		type: 'dateTime',
		default: '',
		description: 'When the coupon stops working. Needs a start date.',
		routing: body('end_date'),
	},
	{
		displayName: 'Notes',
		name: 'notes',
		type: 'string',
		default: '',
		typeOptions: { rows: 2 },
		description: 'Internal notes',
		routing: body('notes'),
	},
	{
		displayName: 'Priority',
		name: 'priority',
		type: 'number',
		default: 0,
		typeOptions: { minValue: 0 },
		description: 'Order in which stacked coupons are applied; lower numbers first',
		routing: body('priority'),
	},
	{
		displayName: 'Start Date',
		name: 'startDate',
		type: 'dateTime',
		default: '',
		description: 'When the coupon starts working',
		routing: body('start_date'),
	},
];

export const couponFields: INodeProperties[] = [
	{ ...couponLocator, displayOptions: { show: show(['delete', 'get', 'update']) } },
	{
		displayName: 'Title',
		name: 'title',
		description: 'Internal name of the coupon, shown in the FluentCart admin',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Summer Sale',
		displayOptions: { show: show(['create']) },
		routing: body('title'),
	},
	{
		displayName: 'Code',
		name: 'code',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. SUMMER20',
		description: 'The code customers enter. Must be unique.',
		displayOptions: { show: show(['create']) },
		routing: body('code'),
	},
	{
		displayName: 'Discount Type',
		name: 'type',
		description: 'Percentage takes the amount as a percent; Fixed takes it in store currency',
		type: 'options',
		required: true,
		default: 'percentage',
		options: typeOptions,
		displayOptions: { show: show(['create']) },
		routing: body('type'),
	},
	{
		displayName: 'Amount',
		name: 'amount',
		type: 'number',
		required: true,
		default: 0,
		typeOptions: { minValue: 0, numberPrecision: 2 },
		description: AMOUNT_DESCRIPTION,
		displayOptions: { show: show(['create']) },
		routing: body('amount'),
	},
	{
		displayName: 'Status',
		name: 'status',
		description: 'Whether customers can use the coupon now',
		type: 'options',
		default: 'active',
		options: statusOptions,
		displayOptions: { show: show(['create']) },
		routing: body('status'),
	},
	{
		displayName: 'Stackable',
		name: 'stackable',
		type: 'boolean',
		default: false,
		description: 'Whether the coupon can be combined with other coupons',
		displayOptions: { show: show(['create']) },
		routing: {
			send: { type: 'body', property: 'stackable', value: '={{ $value ? "yes" : "no" }}' },
		},
	},
	{
		displayName: 'Show on Checkout',
		name: 'showOnCheckout',
		type: 'boolean',
		default: false,
		description: 'Whether the coupon is listed on the checkout page',
		displayOptions: { show: show(['create']) },
		routing: {
			send: { type: 'body', property: 'show_on_checkout', value: '={{ $value ? "yes" : "no" }}' },
		},
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['create']) },
		options: dates,
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['update']) },
		options: [
			{
				displayName: 'Amount',
				name: 'amount',
				type: 'number',
				default: 0,
				typeOptions: { minValue: 0, numberPrecision: 2 },
				description: AMOUNT_DESCRIPTION,
				routing: body('amount'),
			},
			{
				displayName: 'Code',
				name: 'code',
				description: 'The code customers enter at checkout, e.g. SUMMER10',
				type: 'string',
				default: '',
				placeholder: 'e.g. SUMMER20',
				routing: body('code'),
			},
			{
				displayName: 'Discount Type',
				name: 'type',
				type: 'options',
				default: 'percentage',
				options: typeOptions,
				routing: body('type'),
			},
			...dates.slice(0, 2),
			dates[2],
			{
				displayName: 'Show on Checkout',
				name: 'showOnCheckout',
				description: 'Whether FluentCart lists the coupon on the checkout page',
				type: 'options',
				default: 'no',
				options: yesNoOptions,
				routing: body('show_on_checkout'),
			},
			{
				displayName: 'Stackable',
				name: 'stackable',
				description: 'Whether the coupon can be combined with other coupons',
				type: 'options',
				default: 'no',
				options: yesNoOptions,
				routing: body('stackable'),
			},
			dates[3],
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				default: 'active',
				options: statusOptions,
				routing: body('status'),
			},
			{
				displayName: 'Title',
				name: 'title',
				type: 'string',
				default: '',
				placeholder: 'e.g. Summer Sale',
				routing: body('title'),
			},
		],
	},
	{ ...conditions, displayOptions: { show: show(['create', 'update']) } },
	...getManyFields(show(['getAll'])),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getAll']) },
		options: [
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				placeholder: 'e.g. SUMMER',
				description: 'Matches the title and code',
				routing: { send: { type: 'query', property: 'search' } },
			},
			{
				displayName: 'View',
				name: 'activeView',
				description: 'Only return coupons in this state',
				type: 'options',
				default: 'active',
				options: [
					{ name: 'Active', value: 'active' },
					{ name: 'Expired', value: 'expired' },
				],
				routing: { send: { type: 'query', property: 'active_view' } },
			},
		],
	},
	...outputFields(
		show(['create', 'get', 'getAll', 'update']),
		COUPON_SIMPLE_FIELDS,
		COUPON_ALL_FIELDS,
	),
];

addOperations('coupon', couponOperations, couponFields, [
	{
		name: 'Get Codes',
		value: 'getCodes',
		action: 'Get coupon codes',
		description: 'List every coupon code, for picking one on an order',
		method: 'GET',
		path: '/coupons/listCoupons',
		rootProperty: 'coupons',
		limit: true,
	},
	{
		name: 'Get Settings',
		value: 'getSettings',
		action: 'Get coupon settings',
		description: 'Retrieve whether the coupon field shows at checkout',
		method: 'GET',
		path: '/coupons/getSettings',
	},
	{
		name: 'Update Settings',
		value: 'updateSettings',
		action: 'Update coupon settings',
		description: 'Set whether the coupon field shows at checkout',
		method: 'POST',
		path: '/coupons/storeCouponSettings',
		params: [
			{ name: 'couponFieldAtCheckout', label: 'Show at Checkout', key: 'show_on_checkout', type: 'boolean', required: true, default: true, description: 'Whether the coupon field shows at checkout' },
		],
	},
]);
