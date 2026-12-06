import { defineResource } from '../../shared/builder';

const yesNo = [
	{ name: 'No', value: 'no' },
	{ name: 'Yes', value: 'yes' },
];

/** The store setup wizard: store details, pages and tax. */
export const onboarding = defineResource('onboarding', 'get', [
	{
		name: 'Create Page',
		value: 'createPage',
		action: 'Create onboarding page',
		description: 'Create one store page (checkout, cart, receipt, shop or customer profile)',
		method: 'POST',
		path: '/onboarding/create-page',
		params: [
			{
				name: 'pageType',
				label: 'Page',
				key: 'content',
				type: 'options',
				required: true,
				default: 'checkout',
				description: 'Which store page to create',
				options: [
					{ name: 'Cart', value: 'cart' },
					{ name: 'Checkout', value: 'checkout' },
					{ name: 'Customer Profile', value: 'customer_profile' },
					{ name: 'Receipt', value: 'receipt' },
					{ name: 'Shop', value: 'shop' },
				],
			},
			{ name: 'pageName', label: 'Page Title', key: 'page_name', required: true, placeholder: 'e.g. Checkout', description: 'Title of the new page' },
			{ name: 'savePageSetting', label: 'Use as Store Page', key: 'save_settings', type: 'boolean', optional: true, default: true, description: 'Whether to set the new page as the store page of that type' },
		],
	},
	{
		name: 'Create Pages',
		value: 'createPages',
		action: 'Create onboarding pages',
		description: 'Create every store page that is not set yet and use them',
		method: 'POST',
		path: '/onboarding/create-pages',
	},
	{
		name: 'Get',
		value: 'get',
		action: 'Get onboarding settings',
		description: 'Retrieve the setup wizard data: pages, currencies, store and tax settings',
		method: 'GET',
		path: '/onboarding',
	},
	{
		name: 'Save',
		value: 'save',
		action: 'Save onboarding settings',
		description: 'Save the store name, logo, currency and category from the setup wizard',
		method: 'POST',
		path: '/onboarding',
		params: [
			{ name: 'onboardingStoreName', label: 'Store Name', key: 'store_name', optional: true, placeholder: 'e.g. My Store', description: "The store's name" },
			{ name: 'onboardingCurrency', label: 'Currency', key: 'currency', optional: true, placeholder: 'e.g. USD', description: 'Three-letter currency code' },
			{ name: 'onboardingCategory', label: 'Category', key: 'category', optional: true, placeholder: 'e.g. digital', description: 'What the store sells' },
			{ name: 'onboardingLogo', label: 'Logo (JSON)', key: 'store_logo', type: 'json', optional: true, default: '{"id": 0, "url": "", "title": ""}', description: 'The logo image' },
		],
	},
	{
		name: 'Save Tax',
		value: 'saveTax',
		action: 'Save onboarding tax settings',
		description: 'Switch tax on and set the store country from the setup wizard',
		method: 'POST',
		path: '/onboarding/save-tax',
		params: [
			{ name: 'enableTax', label: 'Enable Tax', key: 'enable_tax', type: 'options', required: true, default: 'yes', description: 'Whether the store charges tax', options: yesNo },
			{ name: 'storeCountry', label: 'Store Country', key: 'store_country', required: true, placeholder: 'e.g. DE', description: 'Two-letter country code of the store' },
			{
				name: 'taxInclusion',
				label: 'Prices',
				key: 'tax_inclusion',
				type: 'options',
				optional: true,
				default: 'excluded',
				description: 'Whether prices include tax',
				options: [
					{ name: 'Exclude Tax', value: 'excluded' },
					{ name: 'Include Tax', value: 'included' },
				],
			},
			{
				name: 'onboardingEuMethod',
				label: 'EU VAT Method',
				key: 'eu_method',
				type: 'options',
				optional: true,
				default: 'oss',
				description: 'How EU cross-border VAT is charged',
				options: [
					{ name: 'Home Country Rates', value: 'home' },
					{ name: 'One-Stop Shop (OSS)', value: 'oss' },
					{ name: 'Specific Countries', value: 'specific' },
				],
			},
			{ name: 'vatNumber', label: 'VAT Number', key: 'vat_number', optional: true, placeholder: 'e.g. DE123456789', description: "The store's VAT number" },
		],
	},
]);
