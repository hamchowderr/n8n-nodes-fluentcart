import { defineResource, type ParamSpec } from '../../shared/builder';
import { orderLocator } from '../../shared/descriptions';
import { labelToBinary } from './hooks';

const ORDER = '/orders/{orderId}/shipments';
const order: ParamSpec = {
	name: 'orderId',
	label: 'Order',
	description: '',
	property: orderLocator,
	to: 'path',
};
const shipmentId: ParamSpec = {
	name: 'shipmentId',
	label: 'Shipment ID',
	description: "The shipment's ID, as listed by 'Get Many'",
	required: true,
	placeholder: 'e.g. 3',
};
const items = (name: string): ParamSpec => ({
	name,
	label: 'Items (JSON)',
	key: 'items',
	type: 'json',
	required: true,
	default: '[{"order_item_id": 19, "qty": 1}]',
	description:
		"The order items in the parcel as a JSON list: each order item's ID (from the order's order_items) and qty",
});
const unconfirmedId: ParamSpec = {
	name: 'unconfirmedId',
	label: 'Unconfirmed Shipment ID',
	key: 'unconfirmed_id',
	required: true,
	description: "The ID of a label purchase the carrier didn't confirm, from the order's unconfirmed_shipments",
};

/** Shipments (parcels) of an order, with optional carrier labels and tracking. */
export const shipment = defineResource('shipment', 'getAll', [
	{
		name: 'Create',
		value: 'create',
		action: 'Create shipment',
		description:
			'Record a parcel sent for an order, with its items and tracking. With a connected carrier and a quoted rate, it buys the label.',
		method: 'POST',
		path: ORDER,
		rootProperty: 'shipment',
		params: [
			order,
			items('shipmentItems'),
			{ name: 'carrierName', label: 'Carrier Name', key: 'carrier_name', optional: true, description: 'The carrier shown to the customer, e.g. UPS' },
			{ name: 'carrierSlug', label: 'Carrier Slug', key: 'carrier_slug', optional: true, description: "A connected carrier's slug, from 'Shipping > Get Carriers'" },
			{ name: 'trackingNumber', label: 'Tracking Number', key: 'tracking_number', optional: true, description: 'The tracking number' },
			{ name: 'trackingUrl', label: 'Tracking URL', key: 'tracking_url', optional: true, description: 'A tracking link starting with http:// or https://' },
			{ name: 'shipmentNotes', label: 'Notes', key: 'notes', optional: true, description: 'A note kept with the shipment' },
			{
				name: 'notifyCustomer',
				label: 'Notify Customer',
				key: 'notify_customer',
				type: 'boolean',
				optional: true,
				description: 'Whether to email the customer about the shipment',
			},
			{ name: 'shippedAt', label: 'Shipped At', key: 'shipped_at', type: 'dateTime', optional: true, description: 'When the parcel left' },
			{ name: 'shipmentCost', label: 'Cost', key: 'cost', type: 'number', optional: true, description: 'What the shipment cost the store, in cents' },
			{ name: 'shipmentCostCurrency', label: 'Cost Currency', key: 'cost_currency', optional: true, description: 'Currency code of the cost, e.g. USD' },
			{ name: 'selectedRateId', label: 'Rate ID', key: 'selected_rate_id', optional: true, description: "A carrier rate ID from 'Get Quote', to buy that label" },
		],
	},
	{
		name: 'Delete',
		value: 'delete',
		action: 'Delete shipment',
		description: 'Remove a shipment from an order. A bought label may need voiding with the carrier.',
		method: 'DELETE',
		path: `${ORDER}/{shipmentId}`,
		deleted: true,
		params: [order, shipmentId],
	},
	{
		name: 'Dismiss Unconfirmed',
		value: 'dismissUnconfirmed',
		action: 'Dismiss unconfirmed shipment',
		description: "Forget a label purchase the carrier didn't confirm",
		method: 'POST',
		path: `${ORDER}/dismiss-unconfirmed`,
		params: [order, unconfirmedId],
	},
	{
		name: 'Get Label',
		value: 'getLabel',
		action: 'Get shipment label',
		description: "Download a shipment's carrier label as a PDF file",
		method: 'GET',
		path: `${ORDER}/{shipmentId}/label`,
		binary: true,
		postReceive: [labelToBinary],
		params: [order, shipmentId],
	},
	{
		name: 'Get Many',
		value: 'getAll',
		action: 'Get many shipments',
		description: 'List the shipments of an order',
		method: 'GET',
		path: ORDER,
		rootProperty: 'shipments',
		params: [order],
	},
	{
		name: 'Get Quote',
		value: 'quote',
		action: 'Get shipment quote',
		description: 'Get carrier rates for a parcel of order items',
		method: 'POST',
		path: `${ORDER}/quote`,
		rootProperty: 'quote',
		params: [
			order,
			items('quoteItems'),
			{ name: 'quoteCarrierSlug', label: 'Carrier Slug', key: 'carrier_slug', optional: true, description: 'Only rates from this connected carrier' },
		],
	},
	{
		name: 'Recheck Unconfirmed',
		value: 'recheckUnconfirmed',
		action: 'Recheck unconfirmed shipment',
		description: "Ask the carrier again about a label purchase it didn't confirm",
		method: 'POST',
		path: `${ORDER}/recheck-unconfirmed`,
		rootProperty: 'shipment',
		params: [order, unconfirmedId],
	},
	{
		name: 'Refresh Tracking',
		value: 'refreshTracking',
		action: 'Refresh shipment tracking',
		description: "Fetch the latest tracking status from the shipment's carrier",
		method: 'POST',
		path: `${ORDER}/{shipmentId}/refresh-tracking`,
		params: [order, shipmentId],
	},
	{
		name: 'Update Status',
		value: 'updateStatus',
		action: 'Update shipment status',
		description: "Set a shipment's status, e.g. delivered. The order's shipping status follows.",
		method: 'PUT',
		path: `${ORDER}/{shipmentId}`,
		rootProperty: 'shipment',
		params: [
			order,
			shipmentId,
			{
				name: 'shipmentStatus',
				label: 'Status',
				key: 'status',
				type: 'options',
				required: true,
				default: 'delivered',
				description: 'The new shipment status',
				options: [
					{ name: 'Delivered', value: 'delivered' },
					{ name: 'Dispatched', value: 'dispatched' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'In Transit', value: 'in_transit' },
					{ name: 'Returned', value: 'returned' },
				],
			},
		],
	},
]);
