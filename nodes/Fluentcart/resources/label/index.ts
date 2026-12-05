import type { INodeProperties } from 'n8n-workflow';
import { customerLocator, orderLocator } from '../../shared/descriptions';
import { operationRouting } from '../../shared/routing';
import { bindToRecord, describeSelection } from './hooks';

const show = (operation: string[]) => ({ resource: ['label'], operation });

export const labelOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['label'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			action: 'Create label',
			description: 'Add a label, optionally attaching it to an order or a customer',
			routing: operationRouting({
				method: 'POST',
				path: '/labels',
				rootProperty: 'data',
				preSend: [bindToRecord],
			}),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many labels',
			description: 'List every label in the store with its ID',
			routing: operationRouting({ method: 'GET', path: '/labels', rootProperty: 'labels' }),
		},
		{
			name: 'Set',
			value: 'set',
			action: 'Set labels on record',
			description:
				'Replace the labels on an order or a customer with the chosen ones. Labels left out are removed; choose none to clear them.',
			routing: operationRouting({
				method: 'POST',
				path: '/labels/update-label-selections',
				preSend: [bindToRecord],
				postReceive: [describeSelection],
			}),
		},
	],
	default: 'getAll',
};

export const labelFields: INodeProperties[] = [
	{
		displayName: 'Name',
		name: 'value',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. VIP',
		displayOptions: { show: show(['create']) },
		description: 'The label text. Must be unique in the store.',
		routing: { send: { type: 'body', property: 'value' } },
	},
	{
		displayName: 'Attach To',
		name: 'recordType',
		type: 'options',
		noDataExpression: true,
		default: 'none',
		displayOptions: { show: show(['create']) },
		description: 'Whether to also attach the new label to an order or a customer',
		options: [
			{ name: 'Customer', value: 'customer' },
			{ name: 'Nothing', value: 'none' },
			{ name: 'Order', value: 'order' },
		],
	},
	{
		displayName: 'Record Type',
		name: 'recordType',
		type: 'options',
		noDataExpression: true,
		default: 'order',
		displayOptions: { show: show(['set']) },
		description: 'Whether to label an order or a customer',
		options: [
			{ name: 'Customer', value: 'customer' },
			{ name: 'Order', value: 'order' },
		],
	},
	{
		...orderLocator,
		displayOptions: { show: { ...show(['create', 'set']), recordType: ['order'] } },
	},
	{
		...customerLocator,
		displayOptions: { show: { ...show(['create', 'set']), recordType: ['customer'] } },
	},
	{
		displayName: 'Label Names or IDs',
		name: 'labelIds',
		type: 'multiOptions',
		typeOptions: { loadOptionsMethod: 'getLabels' },
		default: [],
		displayOptions: { show: show(['set']) },
		description:
			'The labels the record should have. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		routing: {
			send: { type: 'body', property: 'selectedLabels', value: '={{ $value.map(Number) }}' },
		},
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		displayOptions: { show: show(['getAll']) },
		description: 'Max number of results to return',
		routing: { output: { maxResults: '={{ $value }}' } },
	},
];
