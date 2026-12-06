import { defineResource, type ParamSpec } from '../../shared/builder';

const carrier: ParamSpec = {
	name: 'carrierSlug',
	label: 'Carrier',
	required: true,
	placeholder: 'e.g. manual',
	description: "The carrier's slug, from 'Get Carriers'",
};

/** Store-wide shipping setup: packages and carriers. */
export const shippingSetting = defineResource('shippingSetting', 'getCarriers', [
	{
		name: 'Get Carrier Options',
		value: 'getCarrierOptions',
		action: 'Get shipping carrier options',
		description: 'List carriers a shipment can be recorded with (no settings)',
		method: 'GET',
		path: '/shipping/carrier-options',
		rootProperty: 'carriers',
	},
	{
		name: 'Get Carriers',
		value: 'getCarriers',
		action: 'Get shipping carriers',
		description: 'List carriers with their settings and what they support',
		method: 'GET',
		path: '/shipping/carriers',
		rootProperty: 'carriers',
	},
	{
		name: 'Get Packages',
		value: 'getPackages',
		action: 'Get shipping packages',
		description: 'List the saved package sizes',
		method: 'GET',
		path: '/shipping/packages',
		rootProperty: 'packages',
	},
	{
		name: 'Run Carrier Action',
		value: 'runCarrierAction',
		action: 'Run shipping carrier action',
		description: "Run an action a carrier offers, such as testing its connection. The carrier's own actions are listed in its settings.",
		method: 'POST',
		path: '/shipping/carriers/{carrierSlug}/actions/{carrierAction}',
		params: [
			carrier,
			{ name: 'carrierAction', label: 'Action', required: true, placeholder: 'e.g. test_connection', description: 'The action key' },
			{ name: 'carrierActionData', label: 'Data (JSON)', key: '', type: 'json', optional: true, default: '{}', description: 'Extra fields the action takes' },
		],
	},
	{
		name: 'Save Packages',
		value: 'savePackages',
		action: 'Save shipping packages',
		description: 'Replace the saved package sizes',
		method: 'POST',
		path: '/shipping/packages',
		rootProperty: 'packages',
		params: [
			{
				name: 'packages',
				label: 'Packages (JSON)',
				key: 'packages',
				type: 'json',
				required: true,
				default:
					'[{"name": "Small box", "type": "box", "length": 20, "width": 15, "height": 10, "dimension_unit": "cm", "weight": 0.2, "weight_unit": "kg", "is_default": true}]',
				description: 'Every package as a JSON list. Packages left out are removed.',
			},
		],
	},
	{
		name: 'Update Carrier Settings',
		value: 'updateCarrier',
		action: 'Update shipping carrier settings',
		description: "Save a carrier's settings, using the field keys from 'Get Carriers'",
		method: 'PUT',
		path: '/shipping/carriers/{carrierSlug}/settings',
		rootProperty: 'carrier',
		params: [
			carrier,
			{ name: 'carrierSettings', label: 'Settings (JSON)', key: '', type: 'json', required: true, default: '{"is_active": "yes"}', description: 'The settings as a JSON object' },
		],
	},
]);
