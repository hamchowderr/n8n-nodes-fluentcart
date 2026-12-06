import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INode,
	INodeProperties,
	INodePropertyOptions,
	PreSendAction,
} from 'n8n-workflow';
import { describe, expect, it } from 'vitest';
import { addOperations, defineResource, pathToBody } from '../nodes/Fluentcart/shared/builder';
import { orderLocator } from '../nodes/Fluentcart/shared/descriptions';

const node: INode = {
	id: 'node-1',
	name: 'FluentCart',
	type: 'n8n-nodes-fluentcart.fluentcart',
	typeVersion: 1,
	position: [0, 0],
	parameters: {},
};

function context(parameters: IDataObject) {
	const partial: Partial<IExecuteSingleFunctions> = {
		getNode: () => node,
		getItemIndex: () => 0,
		getNodeParameter: ((name: string, fallback?: unknown, options?: IDataObject) => {
			const value = name in parameters ? parameters[name] : fallback;
			if (value && typeof value === 'object' && '__rl' in (value as IDataObject)) {
				return options?.extractValue ? (value as IDataObject).value : value;
			}
			return value;
		}) as IExecuteSingleFunctions['getNodeParameter'],
	};
	return partial as IExecuteSingleFunctions;
}

const resource = defineResource('widget', 'getAll', [
	{
		name: 'Update',
		value: 'update',
		action: 'Update widget',
		description: 'Change a widget',
		method: 'PUT',
		path: '/widgets/{widgetId}',
		params: [
			{ name: 'widgetId', label: 'Widget ID', description: 'The widget', required: true },
			{ name: 'title', label: 'Title', key: 'data.title', required: true, description: 'Title' },
			{ name: 'ids', label: 'IDs', key: 'ids', list: true, description: 'IDs' },
			{ name: 'settings', label: 'Settings', key: '', type: 'json', description: 'Settings' },
			{ name: 'note', label: 'Note', key: 'note', optional: true, description: 'Note' },
			{ name: 'tag', label: 'Tag', key: 'tag', to: 'query', optional: true, description: 'Tag' },
		],
	},
	{
		name: 'Get Many',
		value: 'getAll',
		action: 'Get many widgets',
		description: 'List widgets',
		method: 'GET',
		path: '/widgets',
		rootProperty: 'widgets.data',
		paginate: true,
	},
	{
		name: 'Delete',
		value: 'delete',
		action: 'Delete widget',
		description: 'Remove a widget',
		method: 'DELETE',
		path: '/widgets/{widgetId}',
		deleted: true,
		params: [
			{ name: 'widgetId', label: 'Widget ID', description: 'The widget', required: true },
		],
	},
]);

const option = (value: string) =>
	(resource.operations.options as INodePropertyOptions[]).find((o) => o.value === value);
const field = (name: string) => resource.fields.find((f) => f.name === name) as INodeProperties;

async function runPreSend(value: string, parameters: IDataObject) {
	const steps = (option(value)?.routing?.send?.preSend ?? []) as PreSendAction[];
	let request: IHttpRequestOptions = {
		url: String(option(value)?.routing?.request?.url),
		method: option(value)?.routing?.request?.method,
	};
	const ctx = context(parameters);
	for (const step of steps) request = await step.call(ctx, request);
	return request;
}

describe('defineResource', () => {
	it('lists operations alphabetically with their routing', () => {
		const names = (resource.operations.options as INodePropertyOptions[]).map((o) => o.name);
		expect(names).toEqual(['Delete', 'Get Many', 'Update']);
		expect(option('update')?.routing?.request).toEqual({ method: 'PUT', url: '/widgets/{widgetId}' });
	});

	it('shows one shared parameter for every operation that uses it', () => {
		expect(resource.fields.filter((f) => f.name === 'widgetId')).toHaveLength(1);
		expect(field('widgetId').displayOptions?.show?.operation).toEqual(['update', 'delete']);
	});

	it('puts optional parameters in an Additional Fields collection', () => {
		const collection = field('updateFields');
		expect(collection.type).toBe('collection');
		expect((collection.options as INodeProperties[]).map((o) => o.name)).toEqual(['note', 'tag']);
	});

	it('adds Return All and Limit to paginated lists', () => {
		expect(field('returnAll').displayOptions?.show?.operation).toEqual(['getAll']);
		expect(field('limit').displayOptions?.show).toMatchObject({ returnAll: [false] });
	});

	it('refuses two definitions of one parameter', () => {
		expect(() =>
			defineResource('widget', 'a', [
				{
					name: 'A',
					value: 'a',
					action: 'A widget',
					description: 'A',
					method: 'GET',
					path: '/a',
					params: [{ name: 'x', label: 'X', description: 'X', required: true }],
				},
				{
					name: 'B',
					value: 'b',
					action: 'B widget',
					description: 'B',
					method: 'GET',
					path: '/b',
					params: [{ name: 'x', label: 'X', description: 'X', type: 'number' }],
				},
			]),
		).toThrow(/two definitions/);
	});
});

describe('sending parameters', () => {
	it('fills the path, nests dotted keys, splits lists and merges JSON into the body', async () => {
		const request = await runPreSend('update', {
			widgetId: '7',
			title: 'Blue',
			ids: '1, 2,3',
			settings: '{"enabled": "yes"}',
			updateFields: { note: 'hi', tag: 'sale' },
		});
		expect(request.url).toBe('/widgets/7');
		expect(request.body).toEqual({
			data: { title: 'Blue' },
			ids: ['1', '2', '3'],
			enabled: 'yes',
			note: 'hi',
		});
		expect(request.qs).toEqual({ tag: 'sale' });
	});

	it('leaves out empty optional values', async () => {
		const request = await runPreSend('update', {
			widgetId: '7',
			title: 'Blue',
			ids: '',
			settings: '{}',
			updateFields: { note: '' },
		});
		expect(request.body).toEqual({ data: { title: 'Blue' }, ids: [] });
	});

	it('names the parameter when its JSON is invalid', async () => {
		await expect(
			runPreSend('update', { widgetId: '7', title: 'x', settings: '{oops' }),
		).rejects.toThrow("'Settings' isn't valid JSON");
	});
});

describe('addOperations', () => {
	it('reuses an existing parameter of the same definition', () => {
		const operations: INodeProperties = {
			label: 'Operation',
			name: 'operation',
			type: 'options',
			options: [{ name: 'Get', value: 'get' }],
			default: 'get',
		};
		const fields: INodeProperties[] = [
			{ ...orderLocator, displayOptions: { show: { resource: ['order'], operation: ['get'] } } },
		];
		addOperations('order', operations, fields, [
			{
				name: 'Sync',
				value: 'sync',
				action: 'Sync order',
				description: 'Sync',
				method: 'PUT',
				path: '/orders/{orderId}/sync',
				params: [{ name: 'orderId', label: 'Order', description: '', property: orderLocator }],
			},
		]);
		expect(fields).toHaveLength(1);
		expect(fields[0].displayOptions?.show?.operation).toEqual(['get', 'sync']);
	});
});

describe('addOperations on a parameter shown for every operation', () => {
	it('keeps it shown for every operation', () => {
		const operations: INodeProperties = {
			displayName: 'Operation',
			name: 'operation',
			type: 'options',
			options: [{ name: 'Get', value: 'get' }],
			default: 'get',
		};
		const fields: INodeProperties[] = [
			{ ...orderLocator, displayOptions: { show: { resource: ['order'] } } },
		];
		addOperations('order', operations, fields, [
			{
				name: 'Sync',
				value: 'sync',
				action: 'Sync order',
				description: 'Sync',
				method: 'PUT',
				path: '/orders/{orderId}/sync',
				params: [{ name: 'orderId', label: 'Order', description: '', property: orderLocator }],
			},
		]);
		expect(fields[0].displayOptions?.show).toEqual({ resource: ['order'] });
	});
});

describe('pathToBody', () => {
	it('copies path IDs into the body', async () => {
		const ctx = context({ orderId: { __rl: true, mode: 'id', value: '16' }, orderAddressId: '9' });
		const out = await pathToBody({ order_id: 'orderId', id: 'orderAddressId' }).call(ctx, {
			url: '/orders/16/address/9',
			body: { city: 'X' },
		});
		expect(out.body).toEqual({ city: 'X', order_id: '16', id: '9' });
	});
});
