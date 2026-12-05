import type { IDataObject, IExecuteSingleFunctions, INode } from 'n8n-workflow';
import { describe, expect, it } from 'vitest';
import { bindToRecord, describeSelection } from '../nodes/Fluentcart/resources/label/hooks';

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

const order = { __rl: true, mode: 'id', value: '14' };
const customer = { __rl: true, mode: 'list', value: '5' };

describe('bindToRecord', () => {
	it('names an order by model and ID', async () => {
		const ctx = context({ recordType: 'order', orderId: order });
		const out = await bindToRecord.call(ctx, { url: '/labels', body: { value: 'VIP' } });
		expect(out.body).toEqual({ value: 'VIP', bind_to_type: 'Order', bind_to_id: 14 });
	});

	it('names a customer', async () => {
		const ctx = context({ recordType: 'customer', customerId: customer });
		const out = await bindToRecord.call(ctx, { url: '/labels', body: {} });
		expect(out.body).toEqual({ bind_to_type: 'Customer', bind_to_id: 5 });
	});

	it('leaves the body alone when attaching to nothing', async () => {
		const ctx = context({ recordType: 'none' });
		const options = { url: '/labels', body: { value: 'VIP' } };
		expect(await bindToRecord.call(ctx, options)).toBe(options);
	});
});

describe('describeSelection', () => {
	it('returns the record and its labels', async () => {
		const ctx = context({ recordType: 'order', orderId: order, labelIds: ['2', '1'] });
		expect(await describeSelection.call(ctx)).toEqual([
			{ json: { record_type: 'order', record_id: 14, label_ids: [2, 1] } },
		]);
	});
});
