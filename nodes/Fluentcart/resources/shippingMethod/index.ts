import { defineResource, type ParamSpec } from '../../shared/builder';

const zone: ParamSpec = {
	name: 'methodZoneId',
	label: 'Shipping Zone ID',
	key: 'zone_id',
	type: 'number',
	required: true,
	description: "The zone the method belongs to, from 'Shipping Zone > Get Many'",
};
const title: ParamSpec = {
	name: 'methodTitle',
	label: 'Title',
	key: 'title',
	required: true,
	placeholder: 'e.g. Standard delivery',
	description: 'Name shown at checkout',
};
const type: ParamSpec = {
	name: 'methodType',
	label: 'Type',
	key: 'type',
	type: 'options',
	required: true,
	default: 'flat_rate',
	description: 'Kind of shipping method',
	options: [
		{ name: 'Flat Rate', value: 'flat_rate' },
		{ name: 'Free Shipping', value: 'free_shipping' },
		{ name: 'Local Pickup', value: 'local_pickup' },
	],
};
const optional: ParamSpec[] = [
	{
		name: 'methodAmount',
		label: 'Amount',
		key: 'amount',
		type: 'number',
		optional: true,
		typeOptions: { numberPrecision: 2 },
		description: "Cost in store currency (not cents), or a percentage when 'Rate Basis' is per price",
	},
	{
		name: 'methodEnabled',
		label: 'Enabled',
		key: 'is_enabled',
		type: 'options',
		optional: true,
		default: 1,
		description: 'Whether checkout offers the method',
		options: [
			{ name: 'No', value: 0 },
			{ name: 'Yes', value: 1 },
		],
	},
	{
		name: 'methodStates',
		label: 'States',
		key: 'states',
		list: true,
		optional: true,
		placeholder: 'e.g. CA, NY',
		description: 'Comma-separated state codes the method is limited to. Leave empty for the whole zone.',
	},
	{
		name: 'configureRate',
		label: 'Rate Basis',
		key: 'settings.configure_rate',
		type: 'options',
		optional: true,
		description: "How 'Amount' is charged",
		options: [
			{ name: 'Per Item', value: 'per_item' },
			{ name: 'Per Order', value: 'per_order' },
			{ name: 'Percentage of Price', value: 'per_price' },
			{ name: 'Weight Tiers', value: 'per_weight' },
		],
	},
	{
		name: 'classAggregation',
		label: 'Shipping Class Charges',
		key: 'settings.class_aggregation',
		type: 'options',
		optional: true,
		description: 'How shipping class costs of several items combine',
		options: [
			{ name: 'Highest Class Only', value: 'highest_class' },
			{ name: 'Sum of All Classes', value: 'sum_all' },
		],
	},
	{
		name: 'weightTiers',
		label: 'Weight Tiers (JSON)',
		key: 'settings.weight_tiers',
		type: 'json',
		optional: true,
		default: '[{"min": 0, "max": 1, "cost": 5}]',
		description: "Tiers for 'Weight Tiers' rates: weight range and cost in store currency",
	},
	{
		name: 'trackingUrlPattern',
		label: 'Tracking URL Pattern',
		key: 'meta.tracking_url_pattern',
		optional: true,
		placeholder: 'e.g. https://carrier.example/track/{tracking_number}',
		description: 'Link pattern for shipment tracking numbers',
	},
];

/** Shipping methods: the options a zone offers at checkout. */
export const shippingMethod = defineResource('shippingMethod', 'create', [
	{
		name: 'Create',
		value: 'create',
		action: 'Create shipping method',
		description: 'Add a shipping method to a zone',
		method: 'POST',
		path: '/shipping/methods',
		params: [zone, title, type, ...optional],
	},
	{
		name: 'Delete',
		value: 'delete',
		action: 'Delete shipping method',
		description: 'Permanently remove a shipping method',
		method: 'DELETE',
		path: '/shipping/methods/{shippingMethodId}',
		deleted: true,
		params: [
			{ name: 'shippingMethodId', label: 'Shipping Method ID', required: true, placeholder: 'e.g. 1', description: "The method's ID, from 'Shipping Zone > Get'" },
		],
	},
	{
		name: 'Update',
		value: 'update',
		action: 'Update shipping method',
		description: 'Replace a shipping method. Fields left out (amount, enabled, states, settings) are cleared.',
		method: 'PUT',
		path: '/shipping/methods',
		params: [
			{ name: 'methodId', label: 'Shipping Method ID', key: 'method_id', type: 'number', required: true, description: "The method's ID, from 'Shipping Zone > Get'" },
			zone,
			title,
			type,
			...optional,
		],
	},
]);
