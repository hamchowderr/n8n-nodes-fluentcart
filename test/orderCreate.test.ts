import type { IDataObject, IExecuteSingleFunctions, INode } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { describe, expect, it, vi } from 'vitest';
import { fetchCreatedOrder, priceNewOrder } from '../nodes/Fluentcart/resources/order/hooks';

const node: INode = {
	id: 'node-1',
	name: 'FluentCart',
	type: 'n8n-nodes-fluentcart.fluentcart',
	typeVersion: 1,
	position: [0, 0],
	parameters: {},
};

function context(parameters: IDataObject, body: unknown) {
	const request = vi.fn().mockResolvedValue({ statusCode: 200, headers: {}, body });
	const partial: Partial<IExecuteSingleFunctions> = {
		getNode: () => node,
		getItemIndex: () => 0,
		getNodeParameter: ((name: string, fallback?: unknown) =>
			name in parameters
				? parameters[name]
				: fallback) as IExecuteSingleFunctions['getNodeParameter'],
		helpers: {
			httpRequestWithAuthentication: request,
		} as unknown as IExecuteSingleFunctions['helpers'],
	};
	return { ctx: partial as IExecuteSingleFunctions, request };
}

const quote = {
	quote_revision: 'rev1',
	total_amount: 310000,
	applied_coupons: { SPRING10: { id: 5, discount: 34500 } },
};

describe('priceNewOrder', () => {
	it('prices the lines, then sends the quote with the order', async () => {
		const { ctx, request } = context(
			{
				customerId: '5',
				'items.item': [
					{ variantId: '2', quantity: 1, unitPrice: 0 },
					{ variantId: 1, quantity: 2, unitPrice: 100000 },
				],
				createFields: { couponCode: ' SPRING10 ', discount: 5, discountLabel: 'Loyalty' },
			},
			quote,
		);
		const out = await priceNewOrder.call(ctx, { url: '/orders', method: 'POST' });
		const priced = request.mock.calls[0][1];
		expect(priced).toMatchObject({ method: 'POST', url: '/orders/price' });
		expect(priced.body).toEqual({
			customer_id: 5,
			order_items: [
				{ id: 1, object_id: 2, quantity: 1 },
				{ id: 2, object_id: 1, quantity: 2, unit_price: 100000, has_custom_price: true },
			],
			applied_coupon: { SPRING10: {} },
			discount: { type: 'fixed', value: 5, label: 'Loyalty', action: 'apply' },
		});
		expect(out.body).toMatchObject({
			customer_id: 5,
			quote_revision: 'rev1',
			total_amount: 310000,
			applied_coupon: quote.applied_coupons,
		});
	});

	it('leaves coupon and discount out when not set', async () => {
		const { ctx, request } = context(
			{ customerId: '5', 'items.item': [{ variantId: '3', quantity: 1 }] },
			quote,
		);
		const out = await priceNewOrder.call(ctx, { url: '/orders' });
		expect(request.mock.calls[0][1].body).toEqual({
			customer_id: 5,
			order_items: [{ id: 1, object_id: 3, quantity: 1 }],
		});
		expect(out.body).not.toHaveProperty('applied_coupon');
		expect(out.body).not.toHaveProperty('discount');
	});

	it('needs at least one item', async () => {
		const { ctx } = context({ customerId: '5', 'items.item': [] }, quote);
		await expect(priceNewOrder.call(ctx, { url: '/orders' })).rejects.toBeInstanceOf(
			NodeOperationError,
		);
	});

	it('rejects a variation that is not a number', async () => {
		const { ctx } = context({ customerId: '5', 'items.item': [{ variantId: 'abc' }] }, quote);
		await expect(priceNewOrder.call(ctx, { url: '/orders' })).rejects.toBeInstanceOf(
			NodeOperationError,
		);
	});
});

describe('fetchCreatedOrder', () => {
	it('returns the saved order', async () => {
		const { ctx, request } = context({}, { order: { id: 14, status: 'on-hold' } });
		const out = await fetchCreatedOrder.call(ctx, [{ json: { order_id: 14, message: 'ok' } }], {
			statusCode: 200,
			headers: {},
			body: {},
		});
		expect(request.mock.calls[0][1]).toMatchObject({ method: 'GET', url: '/orders/14' });
		expect(out).toEqual([{ json: { id: 14, status: 'on-hold' } }]);
	});
});
