import type { IDataObject, IExecuteSingleFunctions, INode } from 'n8n-workflow';
import { describe, expect, it, vi } from 'vitest';
import { keepCouponRequiredFields, toRequestValue } from '../nodes/Fluentcart/resources/coupon/hooks';

const node: INode = {
	id: 'node-1',
	name: 'FluentCart',
	type: 'n8n-nodes-fluentcart.fluentcart',
	typeVersion: 1,
	position: [0, 0],
	parameters: {},
};

function context(body?: unknown) {
	const request = vi.fn().mockResolvedValue({ statusCode: 200, headers: {}, body });
	const parameters: IDataObject = { couponId: { __rl: true, mode: 'id', value: '5' } };
	const partial: Partial<IExecuteSingleFunctions> = {
		getNode: () => node,
		getItemIndex: () => 0,
		getNodeParameter: ((name: string, _fallback?: unknown, options?: IDataObject) => {
			const value = parameters[name] as IDataObject;
			return options?.extractValue ? value.value : value;
		}) as IExecuteSingleFunctions['getNodeParameter'],
		helpers: { httpRequestWithAuthentication: request } as unknown as IExecuteSingleFunctions['helpers'],
	};
	return { ctx: partial as IExecuteSingleFunctions, request };
}

describe('toRequestValue', () => {
	it('renames the stored percent type', () => {
		expect(toRequestValue('type', { type: 'percent' })).toBe('percentage');
	});
	it('turns a fixed amount from cents into store currency', () => {
		expect(toRequestValue('amount', { type: 'fixed', amount: 1050 })).toBe(10.5);
	});
	it('keeps a percentage as it is', () => {
		expect(toRequestValue('amount', { type: 'percent', amount: 20 })).toBe(20);
	});
});

describe('keepCouponRequiredFields', () => {
	it('fills the required fields the user left out', async () => {
		const { ctx, request } = context({
			coupon: {
				title: 'Summer',
				code: 'SUMMER',
				type: 'fixed',
				amount: 500,
				status: 'active',
				stackable: 'no',
				show_on_checkout: 'yes',
			},
		});
		const out = await keepCouponRequiredFields.call(ctx, {
			url: '/coupons/5',
			body: { code: 'WINTER' },
		});
		expect(out.body).toEqual({
			title: 'Summer',
			code: 'WINTER',
			type: 'fixed',
			amount: 5,
			status: 'active',
			stackable: 'no',
			show_on_checkout: 'yes',
		});
		expect(request.mock.calls[0][1]).toMatchObject({ url: '/coupons/5' });
	});
});
