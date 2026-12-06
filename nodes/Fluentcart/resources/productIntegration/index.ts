import { defineResource, type ParamSpec } from '../../shared/builder';
import { productLocator } from '../../shared/descriptions';

const product: ParamSpec = { name: 'productId', label: 'Product', description: '', property: productLocator, to: 'path' };

/** Integration feeds that run for one product (for example FluentCRM tags on purchase). */
export const productIntegration = defineResource('productIntegration', 'getAll', [
	{
		name: 'Delete',
		value: 'delete',
		action: 'Delete product integration',
		description: 'Permanently remove an integration feed from a product',
		method: 'DELETE',
		path: '/products/{productId}/integrations/{productFeedId}',
		deleted: true,
		params: [
			product,
			{ name: 'productFeedId', label: 'Feed ID', description: "The feed's ID, from 'Get Many'", required: true, placeholder: 'e.g. 5' },
		],
	},
	{
		name: 'Get Many',
		value: 'getAll',
		action: 'Get many product integrations',
		description: "List a product's integration feeds and the integrations available",
		method: 'GET',
		path: '/products/{productId}/integrations',
		params: [product],
	},
	{
		name: 'Get Settings',
		value: 'getSettings',
		action: 'Get product integration settings',
		description: 'Retrieve the settings and fields of a new or existing product feed',
		method: 'GET',
		path: '/products/{productId}/integrations/{productIntegrationName}/settings',
		params: [
			product,
			{ name: 'productIntegrationName', label: 'Integration', required: true, placeholder: 'e.g. fluentcrm', description: "The integration's key, from 'Get Many' > 'available_integrations'" },
			{ name: 'productFeedIdQuery', label: 'Feed ID', key: 'integration_id', to: 'query', type: 'number', optional: true, description: 'An existing feed to load. Left out, returns the settings of a new feed.' },
		],
	},
	{
		name: 'Save',
		value: 'save',
		action: 'Save product integration',
		description: "Create or update a product's integration feed, in the shape 'Get Settings' returns. A new feed's ID is not returned; find it with 'Get Many'.",
		method: 'POST',
		path: '/products/{productId}/integrations',
		params: [
			product,
			{ name: 'saveIntegrationName', label: 'Integration', key: 'integration_name', required: true, placeholder: 'e.g. fluentcrm', description: "The integration's key" },
			{
				name: 'productFeedSettings',
				label: 'Feed (JSON)',
				key: 'integration',
				type: 'json',
				required: true,
				default: '{"name": "Tag buyers", "enabled": "yes"}',
				description: "The feed's settings",
			},
			{ name: 'saveProductFeedId', label: 'Feed ID', key: 'integration_id', type: 'number', optional: true, description: 'The feed to update. Left out, a new feed is created.' },
		],
	},
	{
		name: 'Set Status',
		value: 'setStatus',
		action: 'Set product integration status',
		description: "Switch a product's integration feed on or off",
		method: 'POST',
		path: '/products/{productId}/integrations/feed/change-status',
		params: [
			product,
			{ name: 'notificationId', label: 'Feed ID', key: 'notification_id', type: 'number', required: true, default: 0, description: "The feed's ID, from 'Get Many'" },
			{
				name: 'productFeedStatus',
				label: 'Enabled',
				key: 'status',
				type: 'options',
				required: true,
				default: 'yes',
				description: 'Whether the feed runs',
				options: [
					{ name: 'No', value: 'no' },
					{ name: 'Yes', value: 'yes' },
				],
			},
		],
	},
]);
