import { defineResource, type ParamSpec } from '../../shared/builder';

const activityId: ParamSpec = {
	name: 'activityId',
	label: 'Activity ID',
	description: "The activity log entry's ID, from 'Get Many'",
	required: true,
	placeholder: 'e.g. 120',
};

/** The store's activity log (order, payment, product and API events). */
export const activity = defineResource('activity', 'getAll', [
	{
		name: 'Delete',
		value: 'delete',
		action: 'Delete activity',
		description: 'Permanently remove an activity log entry',
		method: 'DELETE',
		path: '/activity/{activityId}',
		deleted: true,
		params: [activityId],
	},
	{
		name: 'Get Many',
		value: 'getAll',
		action: 'Get many activities',
		description: 'List activity log entries, newest first',
		method: 'GET',
		path: '/activity',
		rootProperty: 'activities.data',
		paginate: true,
		params: [
			{ name: 'activitySearch', label: 'Search', key: 'search', to: 'query', optional: true, placeholder: 'e.g. refund', description: 'Text to look for in the title or content' },
			{
				name: 'activityView',
				label: 'Status',
				key: 'active_view',
				to: 'query',
				type: 'options',
				optional: true,
				default: 'success',
				description: 'Only entries with this status',
				options: [
					{ name: 'API', value: 'api' },
					{ name: 'Error', value: 'error' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'Info', value: 'info' },
					{ name: 'Success', value: 'success' },
					{ name: 'Warning', value: 'warning' },
				],
			},
			{
				name: 'activitySortType',
				label: 'Sort Direction',
				key: 'sort_type',
				to: 'query',
				type: 'options',
				optional: true,
				default: 'desc',
				description: 'Oldest or newest first',
				options: [
					{ name: 'Ascending', value: 'asc' },
					{ name: 'Descending', value: 'desc' },
				],
			},
		],
	},
	{
		name: 'Mark Read',
		value: 'markRead',
		action: 'Mark activity read',
		description: 'Mark an activity log entry as read or unread',
		method: 'PUT',
		path: '/activity/{activityId}/mark-read',
		params: [
			activityId,
			{
				name: 'readStatus',
				label: 'Status',
				key: 'status',
				type: 'options',
				required: true,
				default: 'read',
				description: 'Read or unread',
				options: [
					{ name: 'Read', value: 'read' },
					{ name: 'Unread', value: 'unread' },
				],
			},
		],
	},
]);
