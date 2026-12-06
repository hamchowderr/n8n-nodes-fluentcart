import { defineResource } from '../../shared/builder';

/** Tax collected on orders, for filing. */
export const taxRecord = defineResource('taxRecord', 'getAll', [
	{
		name: 'Get Many',
		value: 'getAll',
		action: 'Get many tax records',
		description: 'List tax collected per order, newest first',
		method: 'GET',
		path: '/taxes',
		rootProperty: 'taxes.data',
		paginate: true,
		params: [
			{
				name: 'filedView',
				label: 'Filing Status',
				key: 'active_view',
				to: 'query',
				type: 'options',
				optional: true,
				description: 'Only records with this filing status',
				options: [
					{ name: 'Filed', value: 'filed' },
					{ name: 'Not Filed', value: 'not_filed' },
				],
			},
			{ name: 'taxSearch', label: 'Search', key: 'search', to: 'query', optional: true, description: 'Text to search for' },
		],
	},
	{
		name: 'Mark as Filed',
		value: 'markFiled',
		action: 'Mark tax records as filed',
		description: 'Mark tax records as filed with the tax office',
		method: 'POST',
		path: '/taxes',
		params: [
			{ name: 'taxRecordIds', label: 'Tax Record IDs', key: 'ids', list: true, required: true, placeholder: 'e.g. 1, 2', description: 'Comma-separated IDs of the tax records' },
		],
	},
]);
