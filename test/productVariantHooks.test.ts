import type { IDataObject, IExecuteSingleFunctions, INode } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { describe, expect, it, vi } from 'vitest';
import {
	addProductToVariant,
	mergeVariant,
} from '../nodes/Fluentcart/resources/productVariant/hooks';

const node: INode = {
	id: 'node-1',
	name: 'FluentCart',
	type: 'n8n-nodes-fluentcart.fluentcart',
	typeVersion: 1,
	position: [0, 0],
	parameters: {},
};

const stored = {
	id: 11,
	post_id: 15,
	variation_title: 'Test 512GB',
	sku: 'IP15-TEST-512',
	item_price: 99900,
	compare_price: 109900,
	manage_stock: '1',
	total_stock: 5,
	available: 5,
	stock_status: 'in-stock',
	fulfillment_type: 'physical',
	other_info: { payment_type: 'onetime' },
	media: null,
	thumbnail: null,
};

function context(variantId: unknown) {
	const request = vi.fn().mockResolvedValue({
		statusCode: 200,
		headers: {},
		body: { product: { variants: [stored] } },
	});
	const parameters: IDataObject = {
		productId: { __rl: true, mode: 'id', value: '15' },
		variantId: variantId as IDataObject,
	};
	const partial: Partial<IExecuteSingleFunctions> = {
		getNode: () => node,
		getItemIndex: () => 0,
		getNodeParameter: ((name: string, _fallback?: unknown, options?: IDataObject) => {
			const value = parameters[name] as IDataObject;
			return options?.extractValue && value && typeof value === 'object' ? value.value : value;
		}) as IExecuteSingleFunctions['getNodeParameter'],
		helpers: {
			httpRequestWithAuthentication: request,
		} as unknown as IExecuteSingleFunctions['helpers'],
	};
	return { ctx: partial as IExecuteSingleFunctions, request };
}

describe('addProductToVariant', () => {
	it('adds the product and sets available stock and its status', async () => {
		const { ctx } = context('');
		const out = await addProductToVariant.call(ctx, {
			url: '/products/variants',
			body: {
				variants: { variation_title: 'Red', item_price: 1999, manage_stock: '1', total_stock: 4 },
			},
		});
		expect(out.body).toEqual({
			variants: {
				variation_title: 'Red',
				item_price: 1999,
				manage_stock: '1',
				total_stock: 4,
				available: 4,
				stock_status: 'in-stock',
				post_id: 15,
			},
		});
	});
});

describe('mergeVariant', () => {
	it('sends the whole stored row with the changes', async () => {
		const { ctx, request } = context('11');
		const out = await mergeVariant.call(ctx, {
			url: '/products/variants/11',
			body: { variants: { item_price: 89900 } },
		});
		expect(request.mock.calls[0][1]).toMatchObject({ method: 'GET', url: '/products/15/pricing' });
		const { media, thumbnail, ...row } = stored;
		expect(media).toBeNull();
		expect(thumbnail).toBeNull();
		expect(out.body).toEqual({ variants: { ...row, item_price: 89900 } });
	});

	it('says so when the product has no such variant', async () => {
		const { ctx } = context('99');
		await expect(mergeVariant.call(ctx, { url: '/x', body: {} })).rejects.toBeInstanceOf(
			NodeOperationError,
		);
	});
});
