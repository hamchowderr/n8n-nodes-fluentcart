import { defineResource, type ParamSpec } from '../../shared/builder';

const rateId: ParamSpec = {
	name: 'taxRateId',
	label: 'Tax Rate ID',
	description: "The tax rate's ID, from 'Get Many'",
	required: true,
	placeholder: 'e.g. 4',
};
const country = (name: string): ParamSpec => ({
	name,
	label: 'Country Code',
	required: true,
	placeholder: 'e.g. DE',
	description: 'Two-letter country code',
});
const rateFields = (prefix: string): ParamSpec[] => [
	{ name: `${prefix}Country`, label: 'Country Code', key: 'country', optional: true, placeholder: 'e.g. DE', description: 'Two-letter country code' },
	{ name: `${prefix}State`, label: 'State', key: 'state', optional: true, placeholder: 'e.g. BE', description: 'State code; empty for the whole country' },
	{ name: `${prefix}City`, label: 'City', key: 'city', optional: true, description: 'City the rate is limited to' },
	{ name: `${prefix}Postcode`, label: 'Postal Code', key: 'postcode', optional: true, description: 'Postal code the rate is limited to' },
	{ name: `${prefix}Rate`, label: 'Rate (%)', key: 'rate', type: 'number', optional: true, typeOptions: { numberPrecision: 4 }, description: 'Tax rate in percent' },
	{ name: `${prefix}Name`, label: 'Name', key: 'name', optional: true, placeholder: 'e.g. VAT', description: 'Label shown at checkout' },
	{ name: `${prefix}Group`, label: 'Group', key: 'group', optional: true, description: 'Group name used to sort rates' },
	{ name: `${prefix}Priority`, label: 'Priority', key: 'priority', type: 'number', optional: true, description: 'Priority, from 1' },
	{ name: `${prefix}Compound`, label: 'Compound', key: 'is_compound', type: 'options', optional: true, default: 0, description: 'Whether the rate applies on top of other taxes', options: [{ name: 'No', value: 0 }, { name: 'Yes', value: 1 }] },
	{ name: `${prefix}ForShipping`, label: 'Shipping Rate (%)', key: 'for_shipping', type: 'number', optional: true, description: 'Rate in percent applied to shipping' },
];
const classId = (name: string, required: boolean): ParamSpec => ({
	name,
	label: 'Tax Class ID',
	key: 'class_id',
	type: 'number',
	required,
	optional: !required,
	description: "The tax class, from 'Tax Class > Get Many'",
});

/** Tax rates by country, state, city or postal code. */
export const taxRate = defineResource('taxRate', 'getAll', [
	{
		name: 'Create',
		value: 'create',
		action: 'Create tax rate',
		description: 'Add a tax rate for a place and tax class',
		method: 'POST',
		path: '/tax/country/rate',
		rootProperty: 'tax_rate',
		params: [classId('createClassId', true), ...rateFields('create')],
	},
	{
		name: 'Delete',
		value: 'delete',
		action: 'Delete tax rate',
		description: 'Permanently remove a tax rate',
		method: 'DELETE',
		path: '/tax/country/rate/{taxRateId}',
		deleted: true,
		params: [rateId],
	},
	{
		name: 'Delete Shipping Override',
		value: 'deleteShippingOverride',
		action: 'Delete tax rate shipping override',
		description: 'Remove the shipping tax override of a tax rate',
		method: 'DELETE',
		path: '/tax/rates/country/override/{taxRateId}',
		deleted: true,
		params: [rateId],
	},
	{
		name: 'Get Country Rates',
		value: 'getByCountry',
		action: 'Get tax rates by country',
		description: 'List the tax rates of one country',
		method: 'GET',
		path: '/tax/rates/country/rates/{rateCountryCode}',
		rootProperty: 'tax_rates',
		params: [
			country('rateCountryCode'),
			{ name: 'filterClassId', label: 'Tax Class ID', key: 'class_id', to: 'query', type: 'number', optional: true, description: 'Only rates of this tax class' },
		],
	},
	{
		name: 'Get Many',
		value: 'getAll',
		action: 'Get many tax rates',
		description: 'List every tax rate, grouped by region and country',
		method: 'GET',
		path: '/tax/rates',
		rootProperty: 'tax_rates',
	},
	{
		name: 'Set Shipping Override',
		value: 'setShippingOverride',
		action: 'Set tax rate shipping override',
		description: 'Charge a different tax rate on shipping for a tax rate',
		method: 'POST',
		path: '/tax/rates/country/override',
		params: [
			{ name: 'overrideRateId', label: 'Tax Rate ID', key: 'id', type: 'number', required: true, description: "The tax rate, from 'Get Many'" },
			{ name: 'overrideTaxRate', label: 'Shipping Rate (%)', key: 'override_tax_rate', type: 'number', required: true, description: 'Tax rate in percent to charge on shipping' },
		],
	},
	{
		name: 'Update',
		value: 'update',
		action: 'Update tax rate',
		description: 'Change a tax rate',
		method: 'PUT',
		path: '/tax/country/rate/{taxRateId}',
		rootProperty: 'tax_rate',
		params: [rateId, classId('updateClassId', true), ...rateFields('update')],
	},
]);
