import type { INodeProperties } from 'n8n-workflow';
import { addOperations } from '../../shared/builder';
import { subscriptionExtraOperations } from './extra';
import {
	SUBSCRIPTION_ALL_FIELDS,
	SUBSCRIPTION_SIMPLE_FIELDS,
	subscriptionLocator,
} from '../../shared/descriptions';
import {
	fillFromRecord,
	getManyFields,
	keepCurrentValue,
	operationRouting,
	refetch,
	outputFields,
} from '../../shared/routing';

const show = (operation: string[]) => ({ resource: ['subscription'], operation });
const SUBSCRIPTION_PATH = '/subscriptions/{subscriptionId}';

/**
 * Subscription actions live under the parent order:
 * `/orders/{order}/subscriptions/{subscriptionId}/...`. The subscription is
 * read first and its `parent_order_id` fills `{order}`.
 */
const withParentOrder = fillFromRecord(
	'order',
	SUBSCRIPTION_PATH,
	'subscription',
	'parent_order_id',
);
const action = (suffix: string) => `/orders/{order}/subscriptions/{subscriptionId}/${suffix}`;

export const subscriptionOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['subscription'] } },
	options: [
		{
			name: 'Cancel',
			value: 'cancel',
			action: 'Cancel subscription',
			description: 'Cancel a subscription in FluentCart and at the payment gateway',
			routing: operationRouting({
				method: 'PUT',
				path: action('cancel'),
				prepare: [withParentOrder],
				rootProperty: 'subscription',
				simplifyFields: SUBSCRIPTION_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Charge Now',
			value: 'chargeNow',
			action: 'Charge subscription now',
			description:
				"Try once to charge the subscription's open renewal. A declined card comes back with status failed.",
			routing: operationRouting({
				method: 'POST',
				path: action('charge-now'),
				prepare: [withParentOrder],
			}),
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get subscription with amounts in cents',
			description: 'Retrieve a subscription with its customer, orders and activity. Money amounts are in cents, so 1000 is 10.00.',
			routing: operationRouting({
				method: 'GET',
				path: SUBSCRIPTION_PATH,
				rootProperty: 'subscription',
				simplifyFields: SUBSCRIPTION_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many subscriptions with amounts in cents',
			description: 'List or search subscriptions by customer or product, newest first. Money amounts are in cents, so 1000 is 10.00.',
			routing: operationRouting({
				method: 'GET',
				path: '/subscriptions',
				rootProperty: 'data.data',
				simplifyFields: SUBSCRIPTION_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Skip Renewal',
			value: 'skipRenewal',
			action: 'Skip subscription renewal',
			description:
				'Move the next billing date on by one period without charging. Only for store-billed subscriptions.',
			routing: operationRouting({
				method: 'POST',
				path: action('skip-renewal'),
				prepare: [withParentOrder],
				postReceive: [refetch(SUBSCRIPTION_PATH, 'subscription')],
			}),
		},
		{
			name: 'Update',
			value: 'update',
			action: 'Update subscription',
			description:
				"Change a manual subscription's status, amount, interval or next billing date. Gateway-managed subscriptions can't be changed this way.",
			routing: operationRouting({
				method: 'PUT',
				path: action('update'),
				prepare: [withParentOrder],
				preSend: [keepCurrentValue(SUBSCRIPTION_PATH, 'subscription', '', 'status')],
				rootProperty: 'subscription',
				simplifyFields: SUBSCRIPTION_SIMPLE_FIELDS,
			}),
		},
	],
	default: 'get',
};

export const subscriptionFields: INodeProperties[] = [
	{
		...subscriptionLocator,
		displayOptions: {
			show: show(['cancel', 'chargeNow', 'get', 'skipRenewal', 'update']),
		},
	},
	{
		displayName: 'Reason',
		name: 'cancelReason',
		description: 'Why the subscription is canceled. Saved on the subscription.',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Customer requested cancellation',
		displayOptions: { show: show(['cancel']) },
		routing: { send: { type: 'body', property: 'cancel_reason' } },
	},
	{
		displayName: 'Reason',
		name: 'skipReason',
		type: 'string',
		default: '',
		placeholder: 'e.g. Customer asked to skip one month',
		description: 'Note recorded with the skip',
		displayOptions: { show: show(['skipRenewal']) },
		routing: { send: { type: 'body', property: 'reason' } },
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
				displayName: 'Billing Interval',
				name: 'billingInterval',
				description: 'Billing interval label, e.g. monthly or yearly',
				type: 'string',
				default: '',
				placeholder: 'e.g. monthly',
				routing: { send: { type: 'body', property: 'billing_interval' } },
			},
			{
				displayName: 'Next Billing Date',
				name: 'nextBillingDate',
				description: 'When FluentCart should bill next',
				type: 'dateTime',
				default: '',
				routing: { send: { type: 'body', property: 'next_billing_date' } },
			},
			{
				displayName: 'Recurring Amount',
				name: 'recurringTotal',
				type: 'number',
				default: 0,
				typeOptions: { minValue: 0, numberPrecision: 2 },
				description: 'In store currency, e.g. 29.99 (not cents)',
				routing: { send: { type: 'body', property: 'recurring_total' } },
			},
			{
				displayName: 'Remaining Payments',
				name: 'billTimes',
				type: 'number',
				default: 0,
				typeOptions: { minValue: 0 },
				description: 'Number of billing cycles left. 0 means until canceled.',
				routing: { send: { type: 'body', property: 'bill_times' } },
			},
			{
				displayName: 'Status',
				name: 'status',
				description: 'The new subscription status. Left unset, the current status is kept.',
				type: 'options',
				default: 'active',
				options: [
					{ name: 'Active', value: 'active' },
					{ name: 'Canceled', value: 'canceled' },
					{ name: 'Completed', value: 'completed' },
					{ name: 'Expired', value: 'expired' },
					{ name: 'Past Due', value: 'past_due' },
					{ name: 'Paused', value: 'paused' },
					{ name: 'Trialing', value: 'trialing' },
				],
				routing: { send: { type: 'body', property: 'status' } },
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
				description: 'Search by customer name, email or product',
				type: 'string',
				default: '',
				placeholder: 'e.g. nathan@example.com',
				routing: { send: { type: 'query', property: 'search' } },
			},
			{
				displayName: 'View',
				name: 'activeView',
				type: 'options',
				default: 'active',
				description:
					'Show only the subscriptions in one of the tabs of the FluentCart subscriptions screen',
				options: [
					{ name: 'Active', value: 'active' },
					{ name: 'Canceled', value: 'canceled' },
					{ name: 'Expired', value: 'expired' },
					{ name: 'Expiring', value: 'expiring' },
					{ name: 'Failing', value: 'failing' },
					{ name: 'Intended', value: 'intended' },
					{ name: 'Paused', value: 'paused' },
					{ name: 'Pending', value: 'pending' },
					{ name: 'Trialing', value: 'trialing' },
				],
				routing: { send: { type: 'query', property: 'active_view' } },
			},
		],
	},
	...outputFields(
		show(['cancel', 'get', 'getAll', 'update']),
		SUBSCRIPTION_SIMPLE_FIELDS,
		SUBSCRIPTION_ALL_FIELDS,
	),
];

addOperations('subscription', subscriptionOperations, subscriptionFields, subscriptionExtraOperations);
