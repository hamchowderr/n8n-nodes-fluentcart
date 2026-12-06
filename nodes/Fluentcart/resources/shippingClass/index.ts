import { defineResource, type ParamSpec } from '../../shared/builder';

const classId: ParamSpec = {
	name: 'shippingClassId',
	label: 'Shipping Class ID',
	description: "The shipping class's ID, from 'Get Many'",
	required: true,
	placeholder: 'e.g. 1',
};
const fields: ParamSpec[] = [
	{ name: 'className', label: 'Name', key: 'name', required: true, placeholder: 'e.g. Bulky items', description: 'Class name' },
	{
		name: 'classCost',
		label: 'Cost',
		key: 'cost',
		type: 'number',
		required: true,
		typeOptions: { numberPrecision: 2 },
		description: "Extra charge in store currency (not cents), or a percentage when 'Type' is percentage",
	},
	{
		name: 'classType',
		label: 'Type',
		key: 'type',
		type: 'options',
		required: true,
		default: 'fixed',
		description: "How 'Cost' is applied",
		options: [
			{ name: 'Fixed', value: 'fixed' },
			{ name: 'Percentage', value: 'percentage' },
		],
	},
];
const perItem = (name: string): ParamSpec => ({
	name,
	label: 'Charge Per Item',
	key: 'per_item',
	type: 'options',
	optional: true,
	default: 0,
	description: 'Whether the charge applies to each item instead of once per order',
	options: [
		{ name: 'No', value: 0 },
		{ name: 'Yes', value: 1 },
	],
});

/** Shipping classes: extra shipping charges for groups of products. */
export const shippingClass = defineResource('shippingClass', 'getAll', [
	{
		name: 'Create',
		value: 'create',
		action: 'Create shipping class',
		description: 'Add a shipping class with an extra charge',
		method: 'POST',
		path: '/shipping/classes',
		rootProperty: 'shipping_class',
		params: [...fields, perItem('createPerItem')],
	},
	{
		name: 'Delete',
		value: 'delete',
		action: 'Delete shipping class',
		description: 'Permanently remove a shipping class and unset it on products',
		method: 'DELETE',
		path: '/shipping/classes/{shippingClassId}',
		deleted: true,
		params: [classId],
	},
	{
		name: 'Get',
		value: 'get',
		action: 'Get shipping class',
		description: 'Retrieve a shipping class',
		method: 'GET',
		path: '/shipping/classes/{shippingClassId}',
		rootProperty: 'shipping_class',
		params: [classId],
	},
	{
		name: 'Get Many',
		value: 'getAll',
		action: 'Get many shipping classes',
		description: 'List shipping classes',
		method: 'GET',
		path: '/shipping/classes',
		rootProperty: 'shipping_classes.data',
		paginate: true,
		params: [
			{ name: 'classSearch', label: 'Search', key: 'search', to: 'query', optional: true, description: 'Text the class name contains' },
		],
	},
	{
		name: 'Update',
		value: 'update',
		action: 'Update shipping class',
		description: 'Change a shipping class',
		method: 'PUT',
		path: '/shipping/classes/{shippingClassId}',
		rootProperty: 'shipping_class',
		params: [classId, ...fields, perItem('updatePerItem')],
	},
]);
