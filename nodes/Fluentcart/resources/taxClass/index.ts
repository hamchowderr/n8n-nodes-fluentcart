import { defineResource } from '../../shared/builder';

/** Tax classes: Standard plus up to five more, such as Reduced or Zero. */
export const taxClass = defineResource('taxClass', 'getAll', [
	{
		name: 'Create',
		value: 'create',
		action: 'Create tax class',
		description: "Add a tax class. Use a built-in slug (for example 'reduced') to add that class.",
		method: 'POST',
		path: '/tax/classes',
		rootProperty: 'class',
		params: [
			{ name: 'taxClassTitle', label: 'Title', key: 'title', required: true, placeholder: 'e.g. Reduced', description: 'Class name, at most 30 characters' },
			{ name: 'taxClassSlug', label: 'Built-In Slug', key: 'slug', optional: true, placeholder: 'e.g. reduced', description: "A built-in class to add, from 'Get Many' (next_builtin)" },
		],
	},
	{
		name: 'Delete',
		value: 'delete',
		action: 'Delete tax class',
		description: 'Remove a tax class. Its rates and products move to Standard.',
		method: 'DELETE',
		path: '/tax/classes/{taxClassId}',
		deleted: true,
		params: [{ name: 'taxClassId', label: 'Tax Class ID', required: true, placeholder: 'e.g. 2', description: "The class's ID, from 'Get Many'" }],
	},
	{
		name: 'Get Many',
		value: 'getAll',
		action: 'Get many tax classes',
		description: 'List the tax classes',
		method: 'GET',
		path: '/tax/classes',
		rootProperty: 'classes',
	},
]);
