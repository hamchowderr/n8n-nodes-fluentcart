import type { IDataObject, IExecuteSingleFunctions, INode } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { describe, expect, it, vi } from 'vitest';
import {
	cancelSubscriptionFlag,
	chooseRefundTransaction,
} from '../nodes/Fluentcart/resources/order/hooks';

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
	const parameters: IDataObject = { orderId: { __rl: true, mode: 'id', value: '42' } };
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

describe('chooseRefundTransaction', () => {
	it('keeps a transaction the user chose', async () => {
		const { ctx, request } = context();
		const options = {
			url: '/orders/42/refund',
			body: { refund_info: { transaction_id: 9, amount: 100 } },
		};
		expect(await chooseRefundTransaction.call(ctx, options)).toBe(options);
		expect(request).not.toHaveBeenCalled();
	});

	it("uses the order's latest paid payment", async () => {
		const { ctx, request } = context({
			order: {
				transactions: [
					{ id: 5, status: 'succeeded', transaction_type: 'charge' },
					{ id: 8, status: 'succeeded', transaction_type: 'charge' },
					{ id: 9, status: 'refunded', transaction_type: 'refund' },
					{ id: 7, status: 'failed', transaction_type: 'payment' },
				],
			},
		});
		const out = await chooseRefundTransaction.call(ctx, {
			url: '/orders/42/refund',
			body: { refund_info: { amount: 100 } },
		});
		expect(out.body).toEqual({ refund_info: { amount: 100, transaction_id: 8 } });
		expect(request.mock.calls[0][1]).toMatchObject({ method: 'GET', url: '/orders/42' });
	});

	it('accepts the older paid/payment spelling', async () => {
		const { ctx } = context({
			order: { transactions: [{ id: 3, status: 'paid', transaction_type: 'payment' }] },
		});
		const out = await chooseRefundTransaction.call(ctx, {
			url: '/orders/42/refund',
			body: { refund_info: {} },
		});
		expect(out.body).toEqual({ refund_info: { transaction_id: 3 } });
	});

	it('says so when nothing was paid', async () => {
		const { ctx } = context({ order: { transactions: [] } });
		await expect(
			chooseRefundTransaction.call(ctx, { url: '/orders/42/refund', body: { refund_info: {} } }),
		).rejects.toBeInstanceOf(NodeOperationError);
	});
});

describe('cancelSubscriptionFlag', () => {
	it('sends the string "true" FluentCart expects', async () => {
		const { ctx } = context();
		const out = await cancelSubscriptionFlag.call(ctx, {
			url: '/orders/42/refund',
			body: { refund_info: { amount: 1, cancelSubscription: true } },
		});
		expect(out.body).toEqual({ refund_info: { amount: 1, cancelSubscription: 'true' } });
	});

	it('leaves the flag out when off', async () => {
		const { ctx } = context();
		const out = await cancelSubscriptionFlag.call(ctx, {
			url: '/orders/42/refund',
			body: { refund_info: { amount: 1, cancelSubscription: false } },
		});
		expect(out.body).toEqual({ refund_info: { amount: 1 } });
	});
});
