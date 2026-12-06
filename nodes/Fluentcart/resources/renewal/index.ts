import { defineResource, type ParamSpec } from '../../shared/builder';

const renewalId: ParamSpec = {
	name: 'renewalId',
	label: 'Renewal Invoice ID',
	description: "The renewal invoice's order ID",
	required: true,
	placeholder: 'e.g. 21',
};

/** Renewal invoices: the open renewal orders of store-billed subscriptions. */
export const renewal = defineResource('renewal', 'getAll', [
	{
		name: 'Get',
		value: 'get',
		action: 'Get renewal invoice',
		description: 'Retrieve a renewal invoice with its subscription and payment link',
		method: 'GET',
		path: '/renewals/{renewalId}',
		rootProperty: 'invoice',
		params: [renewalId],
	},
	{
		name: 'Get Many',
		value: 'getAll',
		action: 'Get many renewal invoices',
		description: 'List renewal invoices, newest first, optionally by payment status, customer or subscription order',
		method: 'GET',
		path: '/renewals',
		rootProperty: 'invoices.data',
		paginate: true,
		params: [
			{
				name: 'renewalPaymentStatus',
				label: 'Payment Status',
				key: 'payment_status',
				to: 'query',
				type: 'options',
				optional: true,
				description: 'Only invoices with this payment status',
				options: [
					{ name: 'Failed', value: 'failed' },
					{ name: 'Paid', value: 'paid' },
					{ name: 'Pending', value: 'pending' },
					{ name: 'Scheduled', value: 'scheduled' },
				],
			},
			{
				name: 'renewalCustomerId',
				label: 'Customer ID',
				key: 'customer_id',
				to: 'query',
				type: 'number',
				optional: true,
				description: 'Only invoices of this customer',
			},
			{
				name: 'renewalParentId',
				label: 'Subscription Order ID',
				key: 'parent_id',
				to: 'query',
				type: 'number',
				optional: true,
				description: "Only invoices of the subscription whose first order has this ID",
			},
		],
	},
	{
		name: 'Resend',
		value: 'resend',
		action: 'Resend renewal invoice',
		description: 'Email the renewal invoice with its payment link to the customer again',
		method: 'POST',
		path: '/renewals/{renewalId}/resend',
		params: [renewalId],
	},
	{
		name: 'Void',
		value: 'void',
		action: 'Void renewal invoice',
		description: 'Cancel an unpaid renewal invoice so it can no longer be paid',
		method: 'POST',
		path: '/renewals/{renewalId}/void',
		params: [renewalId],
	},
]);
