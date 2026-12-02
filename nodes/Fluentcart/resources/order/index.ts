import type { INodeProperties } from 'n8n-workflow';
import { ORDER_SIMPLE_FIELDS, orderLocator } from '../../shared/descriptions';
import { getManyFields, operationRouting, simplifyField } from '../../shared/routing';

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
			name: 'Get',
			value: 'get',
			action: 'Get order',
			description: 'Retrieve an order with its items, customer and transactions',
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
			action: 'Get many orders',
			description: 'List orders, newest first',
			routing: operationRouting({
				method: 'GET',
				path: '/orders',
				rootProperty: 'orders.data',
				simplifyFields: ORDER_SIMPLE_FIELDS,
			}),
		},
	],
	default: 'get',
};

export const orderFields: INodeProperties[] = [
	{ ...orderLocator, displayOptions: { show: show(['get']) } },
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
	simplifyField(show(['get', 'getAll'])),
];
