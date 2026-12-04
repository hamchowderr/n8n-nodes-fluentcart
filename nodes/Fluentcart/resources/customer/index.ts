import type { INodeProperties } from 'n8n-workflow';
import {
	CUSTOMER_ALL_FIELDS,
	CUSTOMER_SIMPLE_FIELDS,
	ORDER_ALL_FIELDS,
	ORDER_SIMPLE_FIELDS,
	customerLocator,
} from '../../shared/descriptions';
import {
	getManyFields,
	keepCurrentValue,
	operationRouting,
	outputFields,
} from '../../shared/routing';
import { addCustomerId, buildFullName } from './hooks';

const show = (operation: string[]) => ({ resource: ['customer'], operation });
const CUSTOMER_PATH = '/customers/{customerId}';

/**
 * FluentCart validates an update like a create: these are sent every time.
 * The name goes as `full_name`, built from the first and last name.
 */
const REQUIRED_ON_UPDATE = ['email', 'first_name', 'last_name'];

export const customerOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['customer'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			action: 'Create customer',
			description: 'Add a new customer to the store',
			routing: operationRouting({
				method: 'POST',
				path: '/customers',
				rootProperty: 'data',
				simplifyFields: CUSTOMER_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get customer',
			description: 'Retrieve a customer with address, purchase count and lifetime value',
			routing: operationRouting({
				method: 'GET',
				path: CUSTOMER_PATH,
				rootProperty: 'customer',
				simplifyFields: CUSTOMER_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many customers',
			description: 'List or search customers by name or email, newest first',
			routing: operationRouting({
				method: 'GET',
				path: '/customers',
				rootProperty: 'customers.data',
				simplifyFields: CUSTOMER_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Orders',
			value: 'getOrders',
			action: 'Get customer orders',
			description: "List a customer's orders, newest first",
			routing: operationRouting({
				method: 'GET',
				path: '/customers/{customerId}/orders',
				rootProperty: 'orders.data',
				simplifyFields: ORDER_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Update',
			value: 'update',
			action: 'Update customer',
			description: "Change a customer's details",
			routing: operationRouting({
				method: 'PUT',
				path: CUSTOMER_PATH,
				rootProperty: 'data',
				simplifyFields: CUSTOMER_SIMPLE_FIELDS,
				preSend: [
					keepCurrentValue(CUSTOMER_PATH, 'customer', '', REQUIRED_ON_UPDATE),
					buildFullName,
					addCustomerId,
				],
			}),
		},
	],
	default: 'create',
};

const text = (
	displayName: string,
	name: string,
	key: string,
	placeholder: string,
	description?: string,
): INodeProperties => ({
	displayName,
	name,
	type: 'string',
	default: '',
	placeholder,
	...(description ? { description } : {}),
	routing: { send: { type: 'body', property: key } },
});

function customerFields(forUpdate: boolean): INodeProperties[] {
	return [
		text('City', 'city', 'city', 'e.g. Berlin', "City of the customer's address"),
		text('Country', 'country', 'country', 'e.g. DE', 'Two-letter country code'),
		...(forUpdate
			? [
					text(
						'Email',
						'email',
						'email',
						'e.g. nathan@example.com',
						'New email address for the customer',
					),
				]
			: []),
		...(forUpdate
			? [
					text(
						'First Name',
						'firstName',
						'first_name',
						'e.g. Nathan',
						"Used when 'Full Name' is empty",
					),
					text(
						'Full Name',
						'fullName',
						'full_name',
						'e.g. Nathan Smith',
						"FluentCart splits it into first and last name at the last space. It replaces 'First Name' and 'Last Name'; leave it empty to use those.",
					),
					text(
						'Last Name',
						'lastName',
						'last_name',
						'e.g. Smith',
						"Used when 'Full Name' is empty",
					),
				]
			: []),
		{
			...text('Notes', 'notes', 'notes', 'e.g. Prefers email', 'Internal notes about the customer'),
			typeOptions: { rows: 3 },
		},
		text(
			'Postal Code',
			'postcode',
			'postcode',
			'e.g. 10115',
			"Postal or ZIP code of the customer's address",
		),
		text('State', 'state', 'state', 'e.g. BE', 'State or province code'),
		{
			displayName: 'WordPress User ID',
			name: 'userId',
			type: 'number',
			default: 0,
			description: 'ID of an existing WordPress user to link to the customer',
			routing: { send: { type: 'body', property: 'user_id', value: '={{ $value || undefined }}' } },
		},
		text('Website', 'userUrl', 'user_url', 'e.g. https://example.com', "The customer's website"),
	];
}

export const customerFieldsDescription: INodeProperties[] = [
	{ ...customerLocator, displayOptions: { show: show(['get', 'getOrders', 'update']) } },
	{
		...text(
			'Email',
			'email',
			'email',
			'e.g. nathan@example.com',
			'Email address of the new customer. It must not belong to another customer.',
		),
		required: true,
		displayOptions: { show: show(['create']) },
	},
	{
		...text(
			'Full Name',
			'fullName',
			'full_name',
			'e.g. Nathan Smith',
			'FluentCart splits it into first and last name at the last space',
		),
		required: true,
		displayOptions: { show: show(['create']) },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['create']) },
		options: [
			...customerFields(false),
			<INodeProperties>{
				displayName: 'Create WordPress User',
				name: 'createWpUser',
				type: 'boolean',
				default: false,
				description: 'Whether to also create a WordPress user account for the customer',
				routing: {
					send: { type: 'body', property: 'wp_user', value: '={{ $value ? "yes" : undefined }}' },
				},
			},
		].sort((a, b) => a.displayName.localeCompare(b.displayName)),
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['update']) },
		options: customerFields(true),
	},
	...getManyFields(show(['getAll', 'getOrders'])),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getAll']) },
		options: [
			{
				...text('Search', 'search', 'search', 'e.g. nathan@example.com'),
				description: 'Matches the name, email or ID. Operators work too, e.g. ltv>1000.',
				routing: { send: { type: 'query', property: 'search' } },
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
				description: 'Field to sort the customers by',
				type: 'options',
				default: 'id',
				options: [
					{ name: 'Created At', value: 'created_at' },
					{ name: 'ID', value: 'id' },
					{ name: 'Last Purchase Date', value: 'last_purchase_date' },
					{ name: 'Lifetime Value', value: 'ltv' },
					{ name: 'Purchase Count', value: 'purchase_count' },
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
	...outputFields(
		show(['create', 'get', 'getAll', 'update']),
		CUSTOMER_SIMPLE_FIELDS,
		CUSTOMER_ALL_FIELDS,
	),
	...outputFields(show(['getOrders']), ORDER_SIMPLE_FIELDS, ORDER_ALL_FIELDS),
];
