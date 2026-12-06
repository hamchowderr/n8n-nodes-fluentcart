import { defineResource, type ParamSpec } from '../../shared/builder';

const zoneId: ParamSpec = {
	name: 'shippingZoneId',
	label: 'Shipping Zone ID',
	description: "The shipping zone's ID, from 'Get Many'",
	required: true,
	placeholder: 'e.g. 1',
};
const region = (name: string, required: boolean): ParamSpec => ({
	name,
	label: 'Region',
	key: 'region',
	required,
	optional: !required,
	placeholder: 'e.g. US',
	description:
		"Two-letter country code, 'all' for every country, or 'selection' to use 'Countries'. Changing it clears the states of the zone's methods.",
});
const zoneFields = (prefix: string): ParamSpec[] => [
	{
		name: `${prefix}Countries`,
		label: 'Countries',
		key: 'meta.countries',
		list: true,
		optional: true,
		placeholder: 'e.g. DE, FR',
		description: "Comma-separated country codes, used when 'Region' is 'selection'",
	},
	{
		name: `${prefix}SelectionType`,
		label: 'Selection Type',
		key: 'meta.selection_type',
		type: 'options',
		optional: true,
		description: "Whether 'Countries' are the ones included or the ones left out",
		options: [
			{ name: 'Excluded', value: 'excluded' },
			{ name: 'Included', value: 'included' },
		],
	},
	{ name: `${prefix}Order`, label: 'Position', key: 'order', type: 'number', optional: true, description: 'Sort position, from 0' },
];

/** Shipping zones: the regions shipping methods apply to. */
export const shippingZone = defineResource('shippingZone', 'getAll', [
	{
		name: 'Create',
		value: 'create',
		action: 'Create shipping zone',
		description: 'Add a region to offer shipping methods in',
		method: 'POST',
		path: '/shipping/zones',
		rootProperty: 'shipping_zone',
		params: [
			{ name: 'zoneName', label: 'Name', key: 'name', required: true, placeholder: 'e.g. Europe', description: 'Zone name' },
			region('createRegion', true),
			...zoneFields('create'),
		],
	},
	{
		name: 'Delete',
		value: 'delete',
		action: 'Delete shipping zone',
		description: 'Permanently remove a shipping zone and its methods',
		method: 'DELETE',
		path: '/shipping/zones/{shippingZoneId}',
		deleted: true,
		params: [zoneId],
	},
	{
		name: 'Get',
		value: 'get',
		action: 'Get shipping zone',
		description: 'Retrieve a shipping zone with its shipping methods',
		method: 'GET',
		path: '/shipping/zones/{shippingZoneId}',
		rootProperty: 'shipping_zone',
		params: [zoneId],
	},
	{
		name: 'Get Countries',
		value: 'getCountries',
		action: 'Get shipping countries',
		description: 'List every country, grouped by continent',
		method: 'GET',
		path: '/shipping/zone/countries',
		rootProperty: 'continents',
	},
	{
		name: 'Get Many',
		value: 'getAll',
		action: 'Get many shipping zones',
		description: 'List shipping zones in their checkout order',
		method: 'GET',
		path: '/shipping/zones',
		rootProperty: 'shipping_zones.data',
		paginate: true,
		params: [
			{ name: 'zoneSearch', label: 'Search', key: 'search', to: 'query', optional: true, description: 'Text the zone name contains' },
		],
	},
	{
		name: 'Get States',
		value: 'getStates',
		action: 'Get shipping states',
		description: 'List the states or provinces of a country',
		method: 'GET',
		path: '/shipping/zone/states',
		rootProperty: 'data',
		params: [
			{ name: 'countryCode', label: 'Country Code', key: 'country_code', to: 'query', required: true, placeholder: 'e.g. US', description: 'Two-letter country code' },
		],
	},
	{
		name: 'Reorder',
		value: 'reorder',
		action: 'Reorder shipping zones',
		description: 'Set the order in which checkout matches zones',
		method: 'POST',
		path: '/shipping/zones/update-order',
		params: [
			{ name: 'zoneIds', label: 'Zone IDs in Order', key: 'zones', list: true, required: true, placeholder: 'e.g. 2, 1', description: 'Comma-separated zone IDs in the new order' },
		],
	},
	{
		name: 'Update',
		value: 'update',
		action: 'Update shipping zone',
		description: 'Change a shipping zone. The name is always sent; other fields left out are cleared.',
		method: 'PUT',
		path: '/shipping/zones/{shippingZoneId}',
		rootProperty: 'shipping_zone',
		params: [
			zoneId,
			{ name: 'zoneName', label: 'Name', key: 'name', required: true, placeholder: 'e.g. Europe', description: 'Zone name' },
			region('updateRegion', false),
			...zoneFields('update'),
		],
	},
]);
