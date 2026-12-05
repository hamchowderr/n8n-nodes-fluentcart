import type { IDataObject, IExecuteSingleFunctions, INode } from 'n8n-workflow';
import { describe, expect, it, vi } from 'vitest';
import {
	keepCouponRequiredFields,
	toRequestConditions,
	toRequestValue,
} from '../nodes/Fluentcart/resources/coupon/hooks';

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
		helpers: {
			httpRequestWithAuthentication: request,
		} as unknown as IExecuteSingleFunctions['helpers'],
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
			conditions: {},
		});
		expect(request.mock.calls[0][1]).toMatchObject({ url: '/coupons/5' });
	});

	it('keeps the stored conditions under the changed ones', async () => {
		const { ctx } = context({
			coupon: {
				title: 'Summer',
				code: 'SUMMER',
				type: 'percentage',
				amount: 15,
				status: 'active',
				stackable: 'no',
				show_on_checkout: 'no',
				conditions: {
					min_purchase_amount: 700,
					max_discount_amount: 300,
					max_purchase_amount: 100,
					max_uses: 4,
					buy_quantity: null,
				},
			},
		});
		const out = await keepCouponRequiredFields.call(ctx, {
			url: '/coupons/5',
			body: { conditions: { max_uses: 9 } },
		});
		expect((out.body as { conditions: unknown }).conditions).toEqual({
			min_purchase_amount: 7,
			max_discount_amount: 3,
			max_purchase_amount: 100,
			max_uses: 9,
		});
	});
});

describe('toRequestConditions', () => {
	it('returns nothing for a missing or odd value', () => {
		expect(toRequestConditions(undefined)).toEqual({});
		expect(toRequestConditions([])).toEqual({});
	});
});
