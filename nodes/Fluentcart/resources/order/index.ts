import type { INodeProperties } from 'n8n-workflow';
import { addOperations } from '../../shared/builder';
import { orderExtraOperations } from './extra';
import {
	ORDER_ALL_FIELDS,
	ORDER_SIMPLE_FIELDS,
	customerLocator,
	orderLocator,
} from '../../shared/descriptions';
import { getManyFields, operationRouting, refetch, outputFields } from '../../shared/routing';
import {
	cancelSubscriptionFlag,
	chooseRefundTransaction,
	fetchCreatedOrder,
	priceNewOrder,
} from './hooks';

const show = (operation: string[]) => ({ resource: ['order'], operation });
const ORDER_PATH = '/orders/{orderId}';

export const orderOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['order'] } },
	options: [
		{
			name: 'Change Customer',
			value: 'changeCustomer',
			action: 'Change order customer',
			description: 'Move an order, its renewals and subscriptions to another existing customer',
			routing: operationRouting({
				method: 'POST',
				path: '/orders/{orderId}/change-customer',
				postReceive: [refetch(ORDER_PATH, 'order')],
			}),
		},
		{
			name: 'Create',
			value: 'create',
			action: 'Create order',
			description:
				'Create a manual order for a customer from product variants. FluentCart prices it (coupon and discount included) and saves it as pending, ready for Mark as Paid.',
			routing: operationRouting({
				method: 'POST',
				path: '/orders',
				preSend: [priceNewOrder],
				postReceive: [fetchCreatedOrder],
			}),
		},
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete order',
			description:
				'Permanently remove an order with its transactions and items. For a subscription order this also removes its renewals and subscriptions.',
			routing: operationRouting({ method: 'DELETE', path: ORDER_PATH, deleted: true }),
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get order with amounts in cents',
			description: 'Retrieve an order with its items, customer and transactions. Money amounts are in cents, so 1000 is 10.00.',
			routing: operationRouting({
				method: 'GET',
				path: ORDER_PATH,
				rootProperty: 'order',
				simplifyFields: ORDER_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many orders with amounts in cents',
			description: 'List or search orders, newest first, by invoice number, customer or status. Money amounts are in cents, so 1000 is 10.00.',
			routing: operationRouting({
				method: 'GET',
				path: '/orders',
				rootProperty: 'orders.data',
				simplifyFields: ORDER_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Mark as Paid',
			value: 'markAsPaid',
			action: 'Mark order as paid',
			description: 'Record the payment for a pending order, for example a bank transfer received',
			routing: operationRouting({
				method: 'POST',
				path: '/orders/{orderId}/mark-as-paid',
				postReceive: [refetch(ORDER_PATH, 'order')],
			}),
		},
		{
			name: 'Refund',
			value: 'refund',
			action: 'Refund order',
			description:
				'Refund all or part of a paid order (amount in cents) through its payment gateway, or record it locally, optionally cancelling the subscription',
			routing: operationRouting({
				method: 'POST',
				path: '/orders/{orderId}/refund',
				preSend: [chooseRefundTransaction, cancelSubscriptionFlag],
			}),
		},
		{
			name: 'Update Status',
			value: 'updateStatus',
			action: 'Update order status',
			description: 'Change the order status or the shipping status of an order',
			routing: operationRouting({
				method: 'PUT',
				path: '/orders/{orderId}/statuses',
				postReceive: [refetch(ORDER_PATH, 'order')],
			}),
		},
	],
	default: 'get',
};

export const orderFields: INodeProperties[] = [
	{
		...orderLocator,
		displayOptions: {
			show: show(['changeCustomer', 'delete', 'get', 'markAsPaid', 'refund', 'updateStatus']),
		},
	},
	{
		...customerLocator,
		displayName: 'New Customer',
		description: 'The customer the order moves to',
		displayOptions: { show: show(['changeCustomer']) },
		routing: { send: { type: 'body', property: 'customer_id', value: '={{ Number($value) }}' } },
	},
	{
		...customerLocator,
		description: 'The customer the order is for',
		displayOptions: { show: show(['create']) },
	},
	{
		displayName: 'Items',
		name: 'items',
		type: 'fixedCollection',
		placeholder: 'Add Item',
		required: true,
		default: {},
		typeOptions: { multipleValues: true },
		displayOptions: { show: show(['create']) },
		description: 'The product variants to sell, one line each',
		options: [
			{
				displayName: 'Item',
				name: 'item',
				values: [
					{
						displayName: 'Variant Name or ID',
						name: 'variantId',
						type: 'options',
						typeOptions: { loadOptionsMethod: 'getAllVariants' },
						required: true,
						default: '',
						description:
							'The product variant to sell. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
					},
					{
						displayName: 'Quantity',
						name: 'quantity',
						type: 'number',
						typeOptions: { minValue: 1 },
						default: 1,
						description: 'How many to sell',
					},
					{
						displayName: 'Custom Unit Price (Cents)',
						name: 'unitPrice',
						type: 'number',
						typeOptions: { minValue: 0 },
						default: 0,
						placeholder: 'e.g. 1999',
						description:
							"Price of one unit in the smallest currency unit (1999 = 19.99). Leave 0 to use the variant's price.",
					},
				],
			},
		],
	},
	{
		displayName: 'Additional Fields',
		name: 'createFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['create']) },
		options: [
			{
				displayName: 'Coupon Code',
				name: 'couponCode',
				type: 'string',
				default: '',
				placeholder: 'e.g. SPRING10',
				description: 'Code of an active FluentCart coupon to apply',
			},
			{
				displayName: 'Discount',
				name: 'discount',
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 0,
				placeholder: 'e.g. 5',
				description:
					'A fixed discount off the order in whole units of the store currency (5 = 5.00), as FluentCart takes it',
			},
			{
				displayName: 'Discount Label',
				name: 'discountLabel',
				type: 'string',
				default: '',
				placeholder: 'e.g. Loyalty discount',
				description: 'Name of the discount shown on the order. Default: Discount.',
			},
		],
	},
	{
		displayName: 'Status Type',
		name: 'statusType',
		description: 'Whether to change the order status or the shipping status',
		type: 'options',
		noDataExpression: true,
		default: 'change_order_status',
		displayOptions: { show: show(['updateStatus']) },
		options: [
			{ name: 'Order Status', value: 'change_order_status' },
			{ name: 'Shipping Status', value: 'change_shipping_status' },
		],
		routing: { send: { type: 'body', property: 'action' } },
	},
	{
		displayName: 'Order Status',
		name: 'orderStatus',
		description: 'The new order status',
		type: 'options',
		required: true,
		default: 'completed',
		displayOptions: { show: { ...show(['updateStatus']), statusType: ['change_order_status'] } },
		options: [
			{ name: 'Canceled', value: 'canceled' },
			{ name: 'Completed', value: 'completed' },
			{ name: 'On Hold', value: 'on-hold' },
			{ name: 'Processing', value: 'processing' },
		],
		routing: { send: { type: 'body', property: 'statuses.order_status' } },
	},
	{
		displayName: 'Shipping Status',
		name: 'shippingStatus',
		description: 'The new shipping status',
		type: 'options',
		required: true,
		default: 'shipped',
		displayOptions: { show: { ...show(['updateStatus']), statusType: ['change_shipping_status'] } },
		options: [
			{ name: 'Delivered', value: 'delivered' },
			{ name: 'Shipped', value: 'shipped' },
			{ name: 'Unshippable', value: 'unshippable' },
			{ name: 'Unshipped', value: 'unshipped' },
		],
		routing: { send: { type: 'body', property: 'statuses.shipping_status' } },
	},
	{
		displayName: 'Adjust Stock',
		name: 'manageStock',
		type: 'boolean',
		default: true,
		displayOptions: { show: show(['updateStatus']) },
		description:
			'Whether FluentCart should change stock levels for the new status (for example, return stock on cancel). When left out, FluentCart leaves stock alone.',
		routing: { send: { type: 'body', property: 'manage_stock' } },
	},
	{
		displayName: 'Additional Fields',
		name: 'markPaidFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['markAsPaid']) },
		options: [
			{
				displayName: 'Note',
				name: 'note',
				type: 'string',
				default: '',
				placeholder: 'e.g. Bank transfer received',
				description: 'Note added to the order',
				routing: { send: { type: 'body', property: 'mark_paid_note' } },
			},
			{
				displayName: 'Payment Method',
				name: 'paymentMethod',
				type: 'string',
				default: 'offline_payment',
				placeholder: 'e.g. offline_payment',
				description: "FluentCart's key for the payment method. Default: offline_payment.",
				routing: { send: { type: 'body', property: 'payment_method' } },
			},
			{
				displayName: 'Payment Reference',
				name: 'reference',
				type: 'string',
				default: '',
				placeholder: 'e.g. CHK-12345',
				description: 'Your reference for the payment, such as a cheque or bank transfer number',
				routing: { send: { type: 'body', property: 'vendor_charge_id' } },
			},
		],
	},
	{
		displayName: 'Amount (Cents)',
		name: 'amount',
		type: 'number',
		required: true,
		default: 0,
		typeOptions: { minValue: 1 },
		placeholder: 'e.g. 2500',
		displayOptions: { show: show(['refund']) },
		description:
			'Amount to refund in the smallest currency unit, as FluentCart stores it: 2500 refunds 25.00',
		routing: { send: { type: 'body', property: 'refund_info.amount' } },
	},
	{
		displayName: 'Additional Fields',
		name: 'refundFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['refund']) },
		options: [
			{
				displayName: 'Cancel Subscription',
				name: 'cancelSubscription',
				type: 'boolean',
				default: false,
				description: "Whether to also cancel the order's subscription",
				routing: { send: { type: 'body', property: 'refund_info.cancelSubscription' } },
			},
			{
				displayName: 'Record Locally Only',
				name: 'forceLocal',
				type: 'boolean',
				default: false,
				description:
					'Whether to record the refund in FluentCart without asking the payment gateway to return the money. Use it when the gateway cannot refund (for example, cash payments) and the money was returned another way. A local refund never cancels the subscription.',
				routing: {
					send: {
						type: 'body',
						property: 'refund_info.force_local',
						value: '={{ $value || undefined }}',
					},
				},
			},
			{
				displayName: 'Transaction ID',
				name: 'transactionId',
				type: 'number',
				default: 0,
				description:
					"ID of the payment transaction to refund. Leave empty to refund the order's latest paid transaction.",
				routing: {
					send: {
						type: 'body',
						property: 'refund_info.transaction_id',
						value: '={{ $value || undefined }}',
					},
				},
			},
		],
	},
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
				placeholder: 'e.g. nathan@example.com',
				description: "Matches the invoice number, the customer's name or email, and item titles",
				routing: { send: { type: 'query', property: 'search' } },
			},
			{
				displayName: 'View',
				name: 'activeView',
				type: 'options',
				default: 'paid',
				description: 'Show only the orders in one of the tabs of the FluentCart orders screen',
				options: [
					{ name: 'Completed', value: 'completed' },
					{ name: 'On Hold', value: 'on-hold' },
					{ name: 'One-Time', value: 'onetime' },
					{ name: 'Paid', value: 'paid' },
					{ name: 'Partially Refunded', value: 'partially_refunded' },
					{ name: 'Processing', value: 'processing' },
					{ name: 'Refunded', value: 'refunded' },
					{ name: 'Renewal', value: 'renewal' },
					{ name: 'Subscription', value: 'subscription' },
					{ name: 'Upgraded From', value: 'upgraded_from' },
					{ name: 'Upgraded To', value: 'upgraded_to' },
				],
				routing: { send: { type: 'query', property: 'active_view' } },
			},
		],
	},
	{
		displayName: 'Sort',
		name: 'sort',
		type: 'collection',
		placeholder: 'Add Sort Option',
		default: {},
		displayOptions: { show: show(['getAll']) },
		options: [
			{
				displayName: 'Sort By',
				name: 'sortBy',
				description: 'Field to sort the orders by',
				type: 'options',
				default: 'id',
				options: [
					{ name: 'Created At', value: 'created_at' },
					{ name: 'ID', value: 'id' },
					{ name: 'Total Amount', value: 'total_amount' },
					{ name: 'Updated At', value: 'updated_at' },
				],
				routing: { send: { type: 'query', property: 'sort_by' } },
			},
			{
				displayName: 'Direction',
				name: 'sortType',
				description: 'Sort order',
				type: 'options',
				default: 'desc',
				options: [
					{ name: 'Ascending', value: 'asc' },
					{ name: 'Descending', value: 'desc' },
				],
				routing: { send: { type: 'query', property: 'sort_type' } },
			},
		],
	},
	...outputFields(show(['get', 'getAll']), ORDER_SIMPLE_FIELDS, ORDER_ALL_FIELDS),
];

addOperations('order', orderOperations, orderFields, orderExtraOperations);
