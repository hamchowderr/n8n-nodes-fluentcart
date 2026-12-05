import type { INodeProperties } from 'n8n-workflow';
import { customerLocator } from '../../shared/descriptions';
import { operationRouting } from '../../shared/routing';
import { mergeAddress, primaryAddressBody, returnAddress } from './hooks';

const show = (operation: string[]) => ({ resource: ['customerAddress'], operation });
const ADDRESS_PATH = '/customers/{customerId}/address';

export const customerAddressOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['customerAddress'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			action: 'Create customer address',
			description:
				'Add a billing or shipping address to a customer. It becomes the primary one when the customer has none of that type.',
			routing: operationRouting({ method: 'POST', path: ADDRESS_PATH, rootProperty: 'data' }),
		},
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete customer address',
			description:
				"Remove one of a customer's addresses. FluentCart keeps the primary address and the last one.",
			routing: operationRouting({ method: 'DELETE', path: ADDRESS_PATH, deleted: true }),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many customer addresses',
			description: "List a customer's addresses, primary first",
			routing: operationRouting({ method: 'GET', path: ADDRESS_PATH, rootProperty: 'addresses' }),
		},
		{
			name: 'Set Primary',
			value: 'setPrimary',
			action: 'Set primary customer address',
			description:
				"Make an address the customer's primary billing or shipping address. The previous primary one of that type stays as a secondary address.",
			routing: operationRouting({
				method: 'POST',
				path: '/customers/{customerId}/address/make-primary',
				preSend: [primaryAddressBody],
				postReceive: [returnAddress],
			}),
		},
		{
			name: 'Update',
			value: 'update',
			action: 'Update customer address',
			description: 'Change fields of an address. Fields left out keep their current value.',
			routing: operationRouting({
				method: 'PUT',
				path: ADDRESS_PATH,
				rootProperty: 'data',
				preSend: [mergeAddress],
			}),
		},
	],
	default: 'getAll',
};

/** Optional address fields, shared by Create and Update. */
function addressFields(withRequired: boolean): INodeProperties[] {
	const field = (
		displayName: string,
		name: string,
		property: string,
		placeholder: string,
		description: string,
	): INodeProperties => ({
		displayName,
		name,
		type: 'string',
		default: '',
		placeholder,
		description,
		routing: { send: { type: 'body', property } },
	});
	const required = [
		field('Address Line 1', 'address1', 'address_1', 'e.g. 1 Main Street', 'Street address'),
		field('City', 'city', 'city', 'e.g. Springfield', 'City or town'),
		field('Country', 'country', 'country', 'e.g. US', 'Two-letter ISO country code'),
		field('Email', 'email', 'email', 'e.g. nathan@example.com', 'Email for this address'),
		field('Name', 'name', 'name', 'e.g. Nathan Smith', 'Full name on the address'),
	];
	const optional = [
		field('Address Line 2', 'address2', 'address_2', 'e.g. Suite 4', 'Apartment, suite or unit'),
		field(
			'Company Name',
			'companyName',
			'company_name',
			'e.g. Acme Inc.',
			'Company on the address',
		),
		field(
			'Label',
			'label',
			'label',
			'e.g. Office',
			'Short name for the address, up to 15 characters',
		),
		field('Phone', 'phone', 'phone', 'e.g. +1 555 0100', 'Phone number for this address'),
		field('Postcode', 'postcode', 'postcode', 'e.g. 90001', 'Postal or ZIP code'),
		field('State', 'state', 'state', 'e.g. CA', 'State, province or region code'),
	];
	return withRequired
		? optional
		: [...required, ...optional].sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export const customerAddressFields: INodeProperties[] = [
	{ ...customerLocator, displayOptions: { show: { resource: ['customerAddress'] } } },
	{
		displayName: 'Address Name or ID',
		name: 'addressId',
		type: 'options',
		typeOptions: {
			loadOptionsMethod: 'getCustomerAddresses',
			loadOptionsDependsOn: ['customerId.value'],
		},
		required: true,
		default: '',
		displayOptions: { show: show(['delete', 'setPrimary', 'update']) },
		description:
			'The address to use. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		routing: {
			send: { type: 'query', property: 'address[id]', value: '={{ Number($value) }}' },
		},
	},
	{
		displayName: 'Type',
		name: 'addressType',
		type: 'options',
		required: true,
		default: 'billing',
		displayOptions: { show: show(['create']) },
		description: 'Whether this is a billing or a shipping address',
		options: [
			{ name: 'Billing', value: 'billing' },
			{ name: 'Shipping', value: 'shipping' },
		],
		routing: { send: { type: 'body', property: 'type' } },
	},
	...addressFields(false)
		.filter((f) => ['name', 'email', 'address1', 'city', 'country'].includes(f.name))
		.map((f) => ({ ...f, required: true, displayOptions: { show: show(['create']) } })),
	{
		displayName: 'Additional Fields',
		name: 'createFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['create']) },
		options: [
			...addressFields(true),
			{
				displayName: 'Primary',
				name: 'isPrimary',
				type: 'boolean',
				default: false,
				description: 'Whether to make this the primary address of its type',
				routing: { send: { type: 'body', property: 'is_primary', value: '={{ $value ? 1 : 0 }}' } },
			},
		],
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['update']) },
		options: addressFields(false),
	},
	{
		displayName: 'Type',
		name: 'typeFilter',
		type: 'options',
		default: '',
		displayOptions: { show: show(['getAll']) },
		description: 'Return only billing or only shipping addresses',
		options: [
			{ name: 'All', value: '' },
			{ name: 'Billing', value: 'billing' },
			{ name: 'Shipping', value: 'shipping' },
		],
		routing: { send: { type: 'query', property: 'type', value: '={{ $value || undefined }}' } },
	},
];
