import type { OpSpec, ParamSpec } from '../../shared/builder';
import { SUBSCRIPTION_SIMPLE_FIELDS, subscriptionLocator } from '../../shared/descriptions';
import { fillFromRecord, refetch } from '../../shared/routing';

const SUBSCRIPTION = '/subscriptions/{subscriptionId}';
const withParentOrder = fillFromRecord('order', SUBSCRIPTION, 'subscription', 'parent_order_id');
const action = (suffix: string) => `/orders/{order}/subscriptions/{subscriptionId}/${suffix}`;
const subscription: ParamSpec = {
	name: 'subscriptionId',
	label: 'Subscription',
	description: '',
	property: subscriptionLocator,
	to: 'path',
};
const vendorIds = (prefix: string): ParamSpec[] => [
	{
		name: `${prefix}VendorSubscriptionId`,
		label: 'Gateway Subscription ID',
		key: 'vendor_subscription_id',
		required: true,
		placeholder: 'e.g. sub_1Q2w3E',
		description: "The subscription's ID at the payment gateway",
	},
	{
		name: `${prefix}VendorCustomerId`,
		label: 'Gateway Customer ID',
		key: 'vendor_customer_id',
		optional: true,
		placeholder: 'e.g. cus_9Z8y7X',
		description: "The customer's ID at the payment gateway",
	},
];
const readBack = [refetch(SUBSCRIPTION, 'subscription')];

/** Subscription actions beyond the core ones (see shared/builder.ts). */
export const subscriptionExtraOperations: OpSpec[] = [
	{
		name: 'Create Renewal',
		value: 'createRenewal',
		action: 'Create subscription renewal',
		description:
			'Create the next renewal invoice now instead of waiting for the billing date. Only for store-billed subscriptions.',
		method: 'POST',
		path: action('create-renewal'),
		prepare: [withParentOrder],
		params: [subscription],
	},
	{
		name: 'Get Early Payment Link',
		value: 'earlyPaymentLink',
		action: 'Get subscription early payment link',
		description: 'Create a link the customer can use to pay the next renewal before it is due',
		method: 'POST',
		path: action('early-payment-link'),
		prepare: [withParentOrder],
		params: [subscription],
	},
	{
		name: 'Pause',
		value: 'pause',
		action: 'Pause subscription',
		description: 'Pause billing until the subscription is resumed',
		method: 'PUT',
		path: action('pause'),
		prepare: [withParentOrder],
		postReceive: readBack,
		simplifyFields: SUBSCRIPTION_SIMPLE_FIELDS,
		params: [subscription],
	},
	{
		name: 'Reactivate',
		value: 'reactivate',
		action: 'Reactivate subscription',
		description: 'Restart a canceled or expired subscription',
		method: 'PUT',
		path: action('reactivate'),
		prepare: [withParentOrder],
		postReceive: readBack,
		params: [subscription],
	},
	{
		name: 'Resume',
		value: 'resume',
		action: 'Resume subscription',
		description: 'Restart billing of a paused subscription',
		method: 'PUT',
		path: action('resume'),
		prepare: [withParentOrder],
		postReceive: readBack,
		params: [subscription],
	},
	{
		name: 'Sync From Gateway',
		value: 'fetch',
		action: 'Sync subscription from gateway',
		description: 'Read the subscription from the payment gateway and update its status and dates',
		method: 'PUT',
		path: action('fetch'),
		prepare: [withParentOrder],
		rootProperty: 'subscription',
		params: [subscription],
	},
	{
		name: 'Update Gateway IDs',
		value: 'updateVendorIds',
		action: 'Update subscription gateway IDs',
		description: "Link the subscription to its record at the payment gateway by the gateway's IDs",
		method: 'PUT',
		path: action('vendor-ids'),
		prepare: [withParentOrder],
		rootProperty: 'subscription',
		params: [subscription, ...vendorIds('update')],
	},
	{
		name: 'Verify Gateway IDs',
		value: 'verifyVendorIds',
		action: 'Verify subscription gateway IDs',
		description:
			'Check gateway IDs against the payment gateway without saving them, and see what the gateway has',
		method: 'POST',
		path: action('verify-vendor-ids'),
		prepare: [withParentOrder],
		rootProperty: 'verification',
		params: [subscription, ...vendorIds('verify')],
	},
];
