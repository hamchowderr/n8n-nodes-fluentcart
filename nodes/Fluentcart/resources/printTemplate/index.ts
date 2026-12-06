import { defineResource } from '../../shared/builder';

/** Print templates for invoices, packing slips and receipts. */
export const printTemplate = defineResource('printTemplate', 'getAll', [
	{
		name: 'Get Many',
		value: 'getAll',
		action: 'Get many print templates',
		description: 'List the print templates with their content',
		method: 'GET',
		path: '/templates/print-templates',
		rootProperty: 'templates',
	},
	{
		name: 'Update',
		value: 'update',
		action: 'Update print templates',
		description: 'Save the content of one or more print templates',
		method: 'PUT',
		path: '/templates/print-templates',
		params: [
			{
				name: 'printTemplates',
				label: 'Templates (JSON)',
				key: 'templates',
				type: 'json',
				required: true,
				default: '[{"key": "invoice_template", "content": ""}]',
				description: "A list of templates, each with the 'key' from 'Get Many' and its new 'content' (HTML)",
			},
		],
	},
]);
