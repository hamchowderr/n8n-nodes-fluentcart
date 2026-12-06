import { defineResource } from '../../shared/builder';

/** Optional store modules (reviews, stock management, Turnstile) and plugin add-ons. */
export const storeModule = defineResource('module', 'getAll', [
	{
		name: 'Activate Add-On',
		value: 'activateAddon',
		action: 'Activate module add-on',
		description: 'Activate an installed FluentCart add-on plugin',
		method: 'POST',
		path: '/settings/modules/plugin-addons/activate',
		params: [
			{ name: 'pluginFile', label: 'Plugin File', key: 'plugin_file', required: true, placeholder: 'e.g. fluent-cart-addon/fluent-cart-addon.php', description: "The plugin file, from 'Get Add-Ons'" },
		],
	},
	{
		name: 'Get Add-Ons',
		value: 'getAddons',
		action: 'Get module add-ons',
		description: 'List the add-on plugins FluentCart offers and whether they are installed',
		method: 'GET',
		path: '/settings/modules/plugin-addons',
		rootProperty: 'addons',
	},
	{
		name: 'Get Many',
		value: 'getAll',
		action: 'Get many modules',
		description: 'Retrieve every module with its settings',
		method: 'GET',
		path: '/settings/modules',
		rootProperty: 'settings',
	},
	{
		name: 'Install Add-On',
		value: 'installAddon',
		action: 'Install module add-on',
		description: 'Install a FluentCart add-on plugin from WordPress.org or a link',
		method: 'POST',
		path: '/settings/modules/plugin-addons/install',
		params: [
			{ name: 'addonSlug', label: 'Plugin Slug', key: 'plugin_slug', required: true, placeholder: 'e.g. fluent-cart-addon', description: "The add-on's slug, from 'Get Add-Ons'" },
			{ name: 'addonSourceType', label: 'Source Type', key: 'source_type', optional: true, placeholder: 'e.g. wordpress', description: "Where it comes from, from 'Get Add-Ons'" },
			{ name: 'addonSourceLink', label: 'Source Link', key: 'source_link', optional: true, description: 'Download link, for add-ons not on WordPress.org' },
			{ name: 'addonAssetPath', label: 'Asset Path', key: 'asset_path', optional: true, description: "Asset path, from 'Get Add-Ons'" },
		],
	},
	{
		name: 'Update',
		value: 'update',
		action: 'Update modules',
		description: "Replace every module's settings, in the shape 'Get Many' returns. Modules left out go back to their defaults.",
		method: 'POST',
		path: '/settings/modules',
		params: [
			{
				name: 'moduleSettings',
				label: 'Modules (JSON)',
				key: '',
				type: 'json',
				required: true,
				default: '{"reviews": {"active": "yes"}}',
				description: "All module settings by module key. Start from the output of 'Get Many' and change what you need.",
			},
		],
	},
	{
		name: 'Verify Turnstile Keys',
		value: 'verifyTurnstile',
		action: 'Verify module Turnstile keys',
		description: 'Check Cloudflare Turnstile keys with a test token',
		method: 'POST',
		path: '/settings/modules/turnstile/verify',
		params: [
			{ name: 'turnstileSiteKey', label: 'Site Key', key: 'site_key', required: true, description: 'Turnstile site key' },
			{ name: 'turnstileSecretKey', label: 'Secret Key', key: 'secret_key', required: true, typeOptions: { password: true }, description: 'Turnstile secret key' },
			{ name: 'turnstileToken', label: 'Token', key: 'token', required: true, description: 'A Turnstile response token to check' },
		],
	},
]);
