import { defineResource } from '../../shared/builder';

/** Reference data: countries, states, filter and search choices, app config. */
export const lookup = defineResource('lookup', 'getCountries', [
	{
		name: 'Get App Config',
		value: 'getAppConfig',
		action: 'Get lookup app config',
		description: "Retrieve the admin app's configuration: REST base, asset URL and shop settings",
		method: 'GET',
		path: '/app/init',
	},
	{
		name: 'Get Countries',
		value: 'getCountries',
		action: 'Get lookup countries',
		description: 'List every country with its code',
		method: 'GET',
		path: '/address-info/countries',
		rootProperty: 'data',
	},
	{
		name: 'Get Country Info',
		value: 'getCountryInfo',
		action: 'Get lookup country info',
		description: "Retrieve a country's name, states and address format, by code or time zone",
		method: 'GET',
		path: '/address-info/get-country-info',
		params: [
			{ name: 'lookupCountryCode', label: 'Country Code', key: 'country_code', to: 'query', optional: true, placeholder: 'e.g. DE', description: 'Two-letter country code' },
			{ name: 'lookupTimezone', label: 'Time Zone', key: 'timezone', to: 'query', optional: true, placeholder: 'e.g. Europe/Berlin', description: 'A time zone to guess the country from' },
		],
	},
	{
		name: 'Get Filter Options',
		value: 'getFilterOptions',
		action: 'Get lookup filter options',
		description: 'Retrieve the choices of an advanced-filter field (products, coupons, labels)',
		method: 'GET',
		path: '/advance_filter/get-filter-options',
		rootProperty: 'options',
		params: [
			{ name: 'remoteDataKey', label: 'Data Key', key: 'remote_data_key', to: 'query', required: true, placeholder: 'e.g. product_variations', description: "The filter field's data key, such as 'product_variations' or 'labels'" },
			{ name: 'filterSearch', label: 'Search', key: 'search', to: 'query', optional: true, description: 'Text to search for' },
			{ name: 'filterIncludeIds', label: 'Include IDs', key: 'include_ids', to: 'query', optional: true, placeholder: 'e.g. 3,7', description: 'Comma-separated IDs to always include' },
			{ name: 'filterLimit', label: 'Limit', key: 'limit', to: 'query', type: 'number', optional: true, default: 20, typeOptions: { minValue: 1 }, description: 'Max number of results to return' },
		],
	},
	{
		name: 'Get Search Options',
		value: 'getSearchOptions',
		action: 'Get lookup search options',
		description: 'Search the choices of a dynamic settings field. The free plugin answers only for Amazon S3 buckets.',
		method: 'GET',
		path: '/forms/search_options',
		rootProperty: 'options',
		params: [
			{ name: 'searchFor', label: 'Search For', key: 'search_for', to: 'query', required: true, placeholder: 'e.g. s3_bucket_list', description: "The field's search key" },
			{ name: 'searchBy', label: 'Search', key: 'search_by', to: 'query', optional: true, placeholder: 'e.g. admin', description: 'Text to search for' },
		],
	},
]);
