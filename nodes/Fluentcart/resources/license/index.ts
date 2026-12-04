import type { INodeProperties } from 'n8n-workflow';
import {
	LICENSE_ALL_FIELDS,
	LICENSE_SIMPLE_FIELDS,
	licenseLocator,
} from '../../shared/descriptions';
import { getManyFields, operationRouting, refetch, outputFields } from '../../shared/routing';
import { formatExpirationDate } from './hooks';

const show = (operation: string[]) => ({ resource: ['license'], operation });
const LICENSE_PATH = '/licensing/licenses/{licenseId}';
const reread = [refetch(LICENSE_PATH, 'license')];

export const licenseOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['license'] } },
	options: [
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete license',
			description: 'Requires FluentCart Pro. Permanently remove a license and its activations.',
			routing: operationRouting({
				method: 'DELETE',
				path: `${LICENSE_PATH}/delete`,
				pro: true,
				deleted: true,
			}),
		},
		{
			name: 'Extend Validity',
			value: 'extendValidity',
			action: 'Extend license validity',
			description:
				'Requires FluentCart Pro. Set a new expiration date, or make the license lifetime.',
			routing: operationRouting({
				method: 'POST',
				path: `${LICENSE_PATH}/extend-validity`,
				pro: true,
				preSend: [formatExpirationDate],
				postReceive: reread,
			}),
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get license',
			description:
				'Requires FluentCart Pro. Retrieve a license with its activations, order and product.',
			routing: operationRouting({
				method: 'GET',
				path: LICENSE_PATH,
				pro: true,
				rootProperty: 'license',
				simplifyFields: LICENSE_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many licenses',
			description: 'Requires FluentCart Pro. List licenses, newest first.',
			routing: operationRouting({
				method: 'GET',
				path: '/licensing/licenses',
				pro: true,
				rootProperty: 'licenses.data',
				simplifyFields: LICENSE_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Regenerate Key',
			value: 'regenerateKey',
			action: 'Regenerate license key',
			description:
				'Requires FluentCart Pro. Replace the license key with a new one. The old key stops working at once.',
			routing: operationRouting({
				method: 'POST',
				path: `${LICENSE_PATH}/regenerate-key`,
				pro: true,
				postReceive: reread,
			}),
		},
		{
			name: 'Update Activation Limit',
			value: 'updateLimit',
			action: 'Update license activation limit',
			description:
				'Requires FluentCart Pro. Change how many sites the license can be activated on.',
			routing: operationRouting({
				method: 'POST',
				path: `${LICENSE_PATH}/update_limit`,
				pro: true,
				postReceive: reread,
			}),
		},
		{
			name: 'Update Status',
			value: 'updateStatus',
			action: 'Update license status',
			description: 'Requires FluentCart Pro. Activate, disable or expire a license.',
			routing: operationRouting({
				method: 'POST',
				path: `${LICENSE_PATH}/update_status`,
				pro: true,
				postReceive: reread,
			}),
		},
	],
	default: 'get',
};

export const licenseFields: INodeProperties[] = [
	{
		...licenseLocator,
		displayOptions: {
			show: show([
				'delete',
				'extendValidity',
				'get',
				'regenerateKey',
				'updateLimit',
				'updateStatus',
			]),
		},
	},
	{
		displayName: 'Status',
		name: 'status',
		description: 'The new license status',
		type: 'options',
		required: true,
		default: 'active',
		options: [
			{ name: 'Active', value: 'active' },
			{ name: 'Disabled', value: 'disabled' },
			{ name: 'Expired', value: 'expired' },
		],
		displayOptions: { show: show(['updateStatus']) },
		routing: { send: { type: 'body', property: 'status' } },
	},
	{
		displayName: 'Activation Limit',
		name: 'activationLimit',
		type: 'number',
		required: true,
		default: 1,
		typeOptions: { minValue: 0 },
		description: 'Number of sites the license can be active on. 0 means unlimited.',
		displayOptions: { show: show(['updateLimit']) },
		routing: { send: { type: 'body', property: 'limit' } },
	},
	{
		displayName: 'Lifetime',
		name: 'lifetime',
		type: 'boolean',
		default: false,
		description: 'Whether the license never expires',
		displayOptions: { show: show(['extendValidity']) },
		routing: {
			send: {
				type: 'body',
				property: 'expiration_date',
				value: '={{ $value ? "lifetime" : undefined }}',
			},
		},
	},
	{
		displayName: 'Expiration Date',
		name: 'expirationDate',
		type: 'dateTime',
		required: true,
		default: '',
		description: 'New expiration date. Any ISO 8601 date works; FluentCart stores it in UTC.',
		displayOptions: { show: { ...show(['extendValidity']), lifetime: [false] } },
		routing: { send: { type: 'body', property: 'expiration_date' } },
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
				description: 'Matches the license key and the customer',
				routing: { send: { type: 'query', property: 'search' } },
			},
			{
				displayName: 'View',
				name: 'activeView',
				description: 'Only return licenses in this state',
				type: 'options',
				default: 'active',
				options: [
					{ name: 'Active', value: 'active' },
					{ name: 'Disabled', value: 'disabled' },
					{ name: 'Expired', value: 'expired' },
					{ name: 'Inactive', value: 'inactive' },
				],
				routing: { send: { type: 'query', property: 'active_view' } },
			},
		],
	},
	...outputFields(show(['get', 'getAll']), LICENSE_SIMPLE_FIELDS, LICENSE_ALL_FIELDS),
];
