import { defineResource } from '../../shared/builder';

/** The FluentCart admin dashboard: setup checklist, stats and widgets. */
export const dashboard = defineResource('dashboard', 'getStats', [
	{
		name: 'Get Setup Checklist',
		value: 'getChecklist',
		action: 'Get dashboard setup checklist',
		description: 'Retrieve the store setup steps and which ones are done',
		method: 'GET',
		path: '/dashboard',
		rootProperty: 'data',
	},
	{
		name: 'Get Stats',
		value: 'getStats',
		action: 'Get dashboard stats',
		description: 'Retrieve the stat cards shown on the dashboard',
		method: 'GET',
		path: '/dashboard/stats',
		rootProperty: 'stats',
	},
	{
		name: 'Get Widgets',
		value: 'getWidgets',
		action: 'Get dashboard widgets',
		description: 'Retrieve the extra widgets add-ons show on an admin page',
		method: 'GET',
		path: '/widgets',
		rootProperty: 'widgets',
		params: [
			{ name: 'widgetFilter', label: 'Page', key: 'filter', to: 'query', required: true, placeholder: 'e.g. single_order_page', description: 'The admin page slot, such as dashboard, single_order_page or customer_page_main' },
			{ name: 'widgetOrderId', label: 'Order ID', key: 'data[order_id]', to: 'query', type: 'number', optional: true, description: 'The order, for the order page slots' },
		],
	},
	{
		name: 'Run Data Backfills',
		value: 'runBackfills',
		action: 'Run dashboard data backfills',
		description: 'Run pending data upgrades FluentCart needs after an update',
		method: 'POST',
		path: '/data-backfills/run',
	},
]);
