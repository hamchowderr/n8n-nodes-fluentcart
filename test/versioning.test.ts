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
import { Fluentcart } from '../nodes/Fluentcart/Fluentcart.node';
import { defineResource } from '../nodes/Fluentcart/shared/builder';
import { FROM_V2, ONLY_V1, moveIntoCollection } from '../nodes/Fluentcart/shared/versioning';

function context(parameters: IDataObject, typeVersion: number) {
	const node: INode = {
		id: 'node-1',
		name: 'FluentCart',
		type: 'n8n-nodes-fluentcart.fluentcart',
		typeVersion,
		position: [0, 0],
		parameters: {},
	};
	const partial: Partial<IExecuteSingleFunctions> = {
		getNode: () => node,
		getItemIndex: () => 0,
		getNodeParameter: ((name: string, fallback?: unknown) =>
			name in parameters ? parameters[name] : fallback) as IExecuteSingleFunctions['getNodeParameter'],
	};
	return partial as IExecuteSingleFunctions;
}

async function runPreSend(
	option: INodePropertyOptions | undefined,
	parameters: IDataObject,
	typeVersion: number,
	request: IHttpRequestOptions = { url: '/', method: 'POST' },
) {
	const steps = (option?.routing?.send?.preSend ?? []) as PreSendAction[];
	const ctx = context(parameters, typeVersion);
	let out = request;
	for (const step of steps) out = await step.call(ctx, out);
	return out;
}

const description = new Fluentcart().description;
const properties = description.properties;
const show = (property: INodeProperties) => (property.displayOptions?.show ?? {}) as IDataObject;
const isV1Only = (property: INodeProperties) =>
	JSON.stringify(show(property)['@version']) === JSON.stringify(ONLY_V1['@version']);

describe('node versions', () => {
	it('offers versions 1 and 2 and defaults to 2', () => {
		expect(description.version).toEqual([1, 2]);
		expect(description.defaultVersion).toBe(2);
	});

	// Each parameter n8n's review asked to move (2026-12-08).
	const moved: Array<[string, string, string]> = [
		['coupon', 'status', 'additionalFields'],
		['coupon', 'stackable', 'additionalFields'],
		['coupon', 'showOnCheckout', 'additionalFields'],
		['customerAddress', 'typeFilter', 'getAllOptions'],
		['emailNotification', 'emailActive', 'updateFields'],
		['order', 'manageStock', 'updateStatusFields'],
		['report', 'groupKey', 'reportOptions'],
		['report', 'reportCurrency', 'reportOptions'],
		['report', 'horizon', 'reportOptions'],
		['report', 'activityPeriod', 'reportOptions'],
		['report', 'riskBucket', 'reportOptions'],
		['report', 'netSalesOnly', 'reportOptions'],
		['report', 'cohortGroupBy', 'reportOptions'],
		['report', 'cohortMetric', 'reportOptions'],
		['report', 'retentionPeriod', 'reportOptions'],
		['subscription', 'skipReason', 'skipRenewalFields'],
	];

	it.each(moved)('%s.%s is top-level only in version 1 and in %s from version 2', (resource, name, collection) => {
		const top = properties.filter(
			(p) => p.name === name && p.type !== 'collection' && (show(p).resource as string[])?.includes(resource),
		);
		expect(top.length).toBeGreaterThan(0);
		for (const property of top) expect(isV1Only(property)).toBe(true);

		const holder = properties.find(
			(p) => p.name === collection && (show(p).resource as string[])?.includes(resource),
		);
		const child = (holder?.options as INodeProperties[] | undefined)?.find((o) => o.name === name);
		expect(child).toBeDefined();
		expect(child?.required).toBeUndefined();
		expect(show(child as INodeProperties)['@version']).toEqual(FROM_V2['@version']);
	});

	it('leaves no optional parameter at the top level in version 2 except the ones each operation is about', () => {
		const skip = new Set(['resource', 'operation', 'returnAll', 'limit', 'maxResults', 'output', 'fields']);
		// Reviewed 2026-12-08: these are the subject of their operation (an empty value clears it) or a mode switch.
		const kept = new Set([
			'customer.customerLabelIds',
			'label.recordType',
			'label.labelIds',
			'license.lifetime',
			'order.statusType',
			'order.setNoteText',
			'product.bundleChildIds',
			'product.termIds',
			'report.rangeKey',
		]);
		const left = properties
			.filter(
				(p) =>
					!skip.has(p.name) &&
					!p.required &&
					!['collection', 'fixedCollection', 'notice'].includes(p.type) &&
					!isV1Only(p),
			)
			.map((p) => `${(show(p).resource as string[])[0]}.${p.name}`)
			.filter((key) => !kept.has(key));
		expect(left).toEqual([]);
	});
});

describe('moveIntoCollection', () => {
	it('joins an existing collection and creates one for operations without', () => {
		const fields: INodeProperties[] = [
			{
				displayName: 'Mode',
				name: 'mode',
				type: 'string',
				default: '',
				displayOptions: { show: { resource: ['widget'], operation: ['a', 'b'] } },
				routing: { send: { type: 'query', property: 'mode' } },
			},
			{
				displayName: 'Additional Fields',
				name: 'aFields',
				type: 'collection',
				default: {},
				displayOptions: { show: { resource: ['widget'], operation: ['a'] } },
				options: [],
			},
		];
		moveIntoCollection(fields, 'widget', ['mode'], { name: 'widgetOptions', displayName: 'Options' });
		expect(show(fields[0])['@version']).toEqual([1]);
		const existing = fields[1].options as INodeProperties[];
		expect(existing[0].name).toBe('mode');
		expect(existing[0].routing).toEqual({ send: { type: 'query', property: 'mode' } });
		const created = fields.find((f) => f.name === 'widgetOptions') as INodeProperties;
		expect(show(created)).toMatchObject({ resource: ['widget'], operation: ['b'], ...FROM_V2 });
		expect(show((created.options as INodeProperties[])[0])['/operation']).toEqual(['b']);
	});

	it('throws on an unknown parameter', () => {
		expect(() => moveIntoCollection([], 'widget', ['nope'], { name: 'x', displayName: 'Options' })).toThrow();
	});
});

describe('optionalFromV2 builder parameters', () => {
	const resource = defineResource('widget', 'update', [
		{
			name: 'Update',
			value: 'update',
			action: 'Update widget',
			description: 'Change a widget',
			method: 'PUT',
			path: '/widgets',
			params: [
				{ name: 'active', label: 'Active', key: 'settings.active', optionalFromV2: true, default: 'yes', description: 'Active' },
				{ name: 'note', label: 'Note', key: 'note', optional: true, description: 'Note' },
			],
		},
	]);
	const option = (resource.operations.options as INodePropertyOptions[])[0];

	it('reads the top-level value in version 1', async () => {
		const out = await runPreSend(option, { active: 'no', updateFields: { active: 'yes' } }, 1);
		expect(out.body).toEqual({ settings: { active: 'no' } });
	});

	it('reads the collection in version 2 and leaves an unset value out', async () => {
		expect((await runPreSend(option, { active: 'no', updateFields: { active: 'yes' } }, 2)).body).toEqual({
			settings: { active: 'yes' },
		});
		expect((await runPreSend(option, { active: 'no', updateFields: {} }, 2)).body).toEqual({});
	});
});

describe('Coupon > Create defaults', () => {
	const option = (
		properties.find((p) => p.name === 'operation' && (show(p).resource as string[])?.includes('coupon'))
			?.options as INodePropertyOptions[]
	).find((o) => o.value === 'create');

	it('fills FluentCart-required fields left unset in version 2', async () => {
		const out = await runPreSend(option, {}, 2, { url: '/coupons', method: 'POST', body: { status: 'disabled' } });
		expect(out.body).toEqual({ status: 'disabled', stackable: 'no', show_on_checkout: 'no' });
	});

	it('adds nothing in version 1', async () => {
		const out = await runPreSend(option, {}, 1, { url: '/coupons', method: 'POST', body: { status: 'active' } });
		expect(out.body).toEqual({ status: 'active' });
	});
});
