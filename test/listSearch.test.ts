import type { IDataObject, ILoadOptionsFunctions, INode } from 'n8n-workflow';
import { describe, expect, it, vi } from 'vitest';
import { listSearch, loadOptions, orderLabel, personName } from '../nodes/Fluentcart/listSearch';

const node: INode = {
	id: 'node-1',
	name: 'FluentCart',
	type: 'n8n-nodes-fluentcart.fluentcart',
	typeVersion: 1,
	position: [0, 0],
	parameters: {},
};

function context(body: unknown) {
	const request = vi.fn().mockResolvedValue({ statusCode: 200, headers: {}, body });
	const partial: Partial<ILoadOptionsFunctions> = {
		getNode: () => node,
		helpers: {
			httpRequestWithAuthentication: request,
		} as unknown as ILoadOptionsFunctions['helpers'],
	};
	return { ctx: partial as ILoadOptionsFunctions, request };
}

describe('labels', () => {
	it('names an order by invoice and customer email', () => {
		expect(orderLabel({ id: 4, invoice_no: 'INV-4', customer: { email: 'a@example.com' } })).toBe(
			'INV-4 (a@example.com)',
		);
		expect(orderLabel({ id: 4 })).toBe('#4');
	});

	it('names a person by full name and email', () => {
		expect(personName({ full_name: 'Nathan Smith', email: 'n@example.com' })).toBe(
			'Nathan Smith (n@example.com)',
		);
		expect(personName({ email: 'n@example.com' })).toBe('n@example.com');
	});
});

describe('searchOrders', () => {
	it('sends the filter and pages until last_page', async () => {
		const { ctx, request } = context({
			orders: { data: [{ id: 7, invoice_no: 'INV-7' }], current_page: 1, last_page: 3 },
		});
		const out = await listSearch.searchOrders.call(ctx, 'smith');
		expect(out.results).toEqual([{ name: 'INV-7', value: '7' }]);
		expect(out.paginationToken).toBe('2');
		const options = request.mock.calls[0][1] as IDataObject;
		expect(options.url).toBe('/orders');
		expect(options.qs).toMatchObject({ search: 'smith', page: 1, per_page: 50 });
	});

	it('stops on the last page', async () => {
		const { ctx } = context({ orders: { data: [], current_page: 3, last_page: 3 } });
		const out = await listSearch.searchOrders.call(ctx, undefined, '3');
		expect(out.paginationToken).toBeUndefined();
	});
});

describe('searchCustomers', () => {
	it('labels customers by name and email', async () => {
		const { ctx, request } = context({
			customers: {
				data: [{ id: 12, full_name: 'Sarah Johnson', email: 's@example.com' }],
				current_page: 1,
				last_page: 1,
			},
		});
		const out = await listSearch.searchCustomers.call(ctx, 'sarah');
		expect(out.results).toEqual([{ name: 'Sarah Johnson (s@example.com)', value: '12' }]);
		expect((request.mock.calls[0][1] as IDataObject).url).toBe('/customers');
	});
});

describe('getProductVariants', () => {
	it("lists the chosen product's variants, sorted", async () => {
		const request = vi.fn().mockResolvedValue({
			statusCode: 200,
			headers: {},
			body: {
				product: {
					variants: [
						{ id: 9, variation_title: 'Yearly', sku: 'Y1' },
						{ id: 8, variation_title: 'Monthly' },
					],
				},
			},
		});
		const partial: Partial<ILoadOptionsFunctions> = {
			getNode: () => node,
			getCurrentNodeParameter: (() => '123') as ILoadOptionsFunctions['getCurrentNodeParameter'],
			helpers: {
				httpRequestWithAuthentication: request,
			} as unknown as ILoadOptionsFunctions['helpers'],
		};
		const out = await loadOptions.getProductVariants.call(partial as ILoadOptionsFunctions);
		expect(out).toEqual([
			{ name: 'Monthly', value: '8', description: undefined },
			{ name: 'Yearly', value: '9', description: 'SKU: Y1' },
		]);
		expect((request.mock.calls[0][1] as IDataObject).url).toBe('/products/123');
	});
});
