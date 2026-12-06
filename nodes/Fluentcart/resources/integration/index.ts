import { defineResource, type ParamSpec } from '../../shared/builder';

const integrationId: ParamSpec = {
	name: 'integrationFeedId',
	label: 'Feed ID',
	description: "The integration feed's ID, from 'Get Feeds'",
	required: true,
	placeholder: 'e.g. 12',
};

const integrationName: ParamSpec = {
	name: 'integrationName',
	label: 'Integration',
	key: 'integration_name',
	required: true,
	placeholder: 'e.g. fluentcrm',
	description: "The integration's key, from 'Get Feeds' > 'available_integrations'",
};

const onOff: ParamSpec = {
	name: 'feedStatus',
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
};

/** Store-wide integration feeds (FluentCRM, webhooks and add-ons) and their settings. */
export const integration = defineResource('integration', 'getFeeds', [
	{
		name: 'Delete Feed',
		value: 'deleteFeed',
		action: 'Delete integration feed',
		description: 'Permanently remove a store-wide integration feed',
		method: 'DELETE',
		path: '/integration/global-feeds/{integrationFeedId}',
		deleted: true,
		params: [integrationId],
	},
	{
		name: 'Get Add-Ons',
		value: 'getAddons',
		action: 'Get integration add-ons',
		description: 'List the integration add-ons and whether they are installed',
		method: 'GET',
		path: '/integration/addons',
		rootProperty: 'addons',
	},
	{
		name: 'Get Dynamic Options',
		value: 'getDynamicOptions',
		action: 'Get integration dynamic options',
		description: 'Look up the choices of a dynamic feed field (products, terms, posts)',
		method: 'GET',
		path: '/integration/feed/dynamic_options',
		rootProperty: 'options',
		params: [
			{ name: 'optionKey', label: 'Option Key', key: 'option_key', to: 'query', required: true, placeholder: 'e.g. product_variations', description: "The field's option key, from the feed settings" },
			{ name: 'subOptionKey', label: 'Sub-Option Key', key: 'sub_option_key', to: 'query', optional: true, placeholder: 'e.g. page', description: 'Post type, for post lookups' },
			{ name: 'optionSearch', label: 'Search', key: 'search', to: 'query', optional: true, description: 'Text to search for' },
		],
	},
	{
		name: 'Get Feed Settings',
		value: 'getFeedSettings',
		action: 'Get integration feed settings',
		description: 'Retrieve the settings and fields of a new or existing feed',
		method: 'GET',
		path: '/integration/global-feeds/settings',
		params: [
			{ ...integrationName, to: 'query' },
			{ name: 'existingFeedId', label: 'Feed ID', key: 'integration_id', to: 'query', type: 'number', optional: true, description: 'An existing feed to load. Left out, returns the settings of a new feed.' },
		],
	},
	{
		name: 'Get Feeds',
		value: 'getFeeds',
		action: 'Get integration feeds',
		description: 'List the store-wide integration feeds and the integrations available',
		method: 'GET',
		path: '/integration/global-feeds',
	},
	{
		name: 'Get Merge Fields',
		value: 'getMergeFields',
		action: 'Get integration merge fields',
		description: 'List the merge fields of an integration list',
		method: 'GET',
		path: '/integration/feed/lists',
		rootProperty: 'merge_fields',
		params: [
			{ ...integrationName, to: 'query' },
			{ name: 'integrationListId', label: 'List ID', key: 'list_id', to: 'query', optional: true, description: "The integration's list" },
		],
	},
	{
		name: 'Get Settings',
		value: 'getSettings',
		action: 'Get integration settings',
		description: "Retrieve an integration's global settings (API keys and connection)",
		method: 'GET',
		path: '/integration/global-settings',
		params: [
			{ name: 'settingsKey', label: 'Integration', key: 'settings_key', to: 'query', required: true, placeholder: 'e.g. fluentcrm', description: "The integration's settings key" },
		],
	},
	{
		name: 'Install Add-On',
		value: 'installAddon',
		action: 'Install integration add-on',
		description: 'Install and activate an integration add-on plugin',
		method: 'POST',
		path: '/integration/feed/install-plugin',
		params: [
			{ name: 'integrationAddon', label: 'Add-On', key: 'addon', required: true, placeholder: 'e.g. fluent-crm', description: "The add-on's key, from 'Get Add-Ons'" },
		],
	},
	{
		name: 'Run Chained Request',
		value: 'runChained',
		action: 'Run integration chained request',
		description: 'Load the dependent choices of a feed field from an integration',
		method: 'POST',
		path: '/integration/feed/chained',
		params: [
			{ name: 'chainedRoute', label: 'Route', key: 'route', required: true, placeholder: 'e.g. fluentcrm', description: 'The integration route that answers the request' },
			{ name: 'chainedData', label: 'Data (JSON)', key: '', type: 'json', optional: true, default: '{}', description: 'Other fields the integration expects' },
		],
	},
	{
		name: 'Save Feed',
		value: 'saveFeed',
		action: 'Save integration feed',
		description: "Create or update a store-wide integration feed, in the shape 'Get Feed Settings' returns. A new feed's ID is not returned; find it with 'Get Feeds'.",
		method: 'POST',
		path: '/integration/global-feeds/settings',
		params: [
			integrationName,
			{
				name: 'feedSettings',
				label: 'Feed (JSON)',
				key: 'integration',
				type: 'json',
				required: true,
				default: '{"name": "My feed", "enabled": "yes"}',
				description: "The feed's settings",
			},
			{ name: 'saveFeedId', label: 'Feed ID', key: 'integration_id', type: 'number', optional: true, description: 'The feed to update. Left out, a new feed is created.' },
		],
	},
	{
		name: 'Save Settings',
		value: 'saveSettings',
		action: 'Save integration settings',
		description: "Save an integration's global settings",
		method: 'POST',
		path: '/integration/global-settings',
		params: [
			{ name: 'saveSettingsKey', label: 'Integration', key: 'settings_key', required: true, placeholder: 'e.g. fluentcrm', description: "The integration's settings key" },
			{
				name: 'integrationSettings',
				label: 'Settings (JSON)',
				key: 'integration',
				type: 'json',
				required: true,
				default: '{}',
				description: "The settings, in the shape 'Get Settings' returns",
			},
		],
	},
	{
		name: 'Set Feed Status',
		value: 'setFeedStatus',
		action: 'Set integration feed status',
		description: 'Switch a store-wide integration feed on or off',
		method: 'POST',
		path: '/integration/global-feeds/change-status/{integrationFeedId}',
		params: [integrationId, onOff],
	},
]);
