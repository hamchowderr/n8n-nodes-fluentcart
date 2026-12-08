import type {
	DeclarativeRestApiSettings,
	IExecutePaginationFunctions,
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	IN8nHttpFullResponse,
	INode,
	INodeExecutionData,
} from 'n8n-workflow';
import { NodeApiError, NodeOperationError } from 'n8n-workflow';
import { describe, expect, it, vi } from 'vitest';
import {
	addToBody,
	fillFromRecord,
	checkResponse,
	keepCurrentValue,
	markDeleted,
	multipartFile,
	paginateAll,
	resolvePathParameters,
	outputFields,
	simplify,
	splitList,
	unwrap,
} from '../nodes/Fluentcart/shared/routing';

const node: INode = {
	id: 'node-1',
	name: 'FluentCart',
	type: 'n8n-nodes-fluentcart.fluentcart',
	typeVersion: 1,
	position: [0, 0],
	parameters: {},
};

function context(
	parameters: IDataObject,
	responses: Array<{ statusCode: number; body: unknown }> = [],
): { ctx: IExecuteSingleFunctions; request: ReturnType<typeof vi.fn> } {
	const request = vi.fn();
	for (const response of responses) request.mockResolvedValueOnce(response);
	const getNodeParameter = (name: string, fallback?: unknown, options?: IDataObject) => {
		const value = name in parameters ? parameters[name] : fallback;
		if (
			options?.extractValue &&
			value !== null &&
			typeof value === 'object' &&
			'__rl' in (value as IDataObject)
		) {
			return (value as IDataObject).value;
		}
		return value;
	};
	const partial: Partial<IExecuteSingleFunctions> = {
		getNode: () => node,
		getItemIndex: () => 0,
		getNodeParameter: getNodeParameter as IExecuteSingleFunctions['getNodeParameter'],
		helpers: {
			httpRequestWithAuthentication: request,
		} as unknown as IExecuteSingleFunctions['helpers'],
	};
	return { ctx: partial as IExecuteSingleFunctions, request };
}

const rl = (mode: string, value: string) => ({ __rl: true, mode, value });
const items = (json: IDataObject): INodeExecutionData[] => [{ json }];
const ok = (body: unknown): IN8nHttpFullResponse => ({ statusCode: 200, headers: {}, body });

describe('resolvePathParameters', () => {
	it('fills ID tokens', async () => {
		const { ctx } = context({ orderId: rl('id', '7'), transactionId: '3' });
		const out = await resolvePathParameters.call(ctx, {
			url: '/orders/{orderId}/transactions/{transactionId}',
			method: 'PUT',
		});
		expect(out.url).toBe('/orders/7/transactions/3');
	});

	it('reads the ID out of a URL-mode locator value', async () => {
		const { ctx } = context({ orderId: { __rl: true, mode: 'url', value: '42' } });
		const out = await resolvePathParameters.call(ctx, { url: '/orders/{orderId}', method: 'GET' });
		expect(out.url).toBe('/orders/42');
	});

	it('rejects a path-traversal ID', async () => {
		const { ctx } = context({ orderId: rl('id', '../x') });
		await expect(
			resolvePathParameters.call(ctx, { url: '/orders/{orderId}', method: 'GET' }),
		).rejects.toBeInstanceOf(NodeOperationError);
	});
});

describe('postReceive helpers', () => {
	it('checkResponse maps a Pro 404', async () => {
		const { ctx } = context({});
		const check = checkResponse({ pro: true, rootProperty: 'sequences.data' });
		await expect(
			check.call(ctx, [], { statusCode: 404, headers: {}, body: { code: 'rest_no_route' } }),
		).rejects.toThrow(/FluentCart Pro/);
	});

	it('checkResponse catches a failure inside a 200', async () => {
		const { ctx } = context({});
		const check = checkResponse({ rootProperty: 'company' });
		await expect(check.call(ctx, [], ok({ message: 'Company not found' }))).rejects.toBeInstanceOf(
			NodeApiError,
		);
	});

	it('unwrap returns one item per record', async () => {
		const { ctx } = context({});
		const out = await unwrap('tags.data').call(
			ctx,
			items({ tags: { data: [{ id: 1 }, { id: 2 }] } }),
			ok({}),
		);
		expect(out).toHaveLength(2);
	});

	it('unwrap wraps plain values in a list as { value }', async () => {
		const { ctx } = context({});
		const out = await unwrap('coupons').call(ctx, items({ coupons: ['SAVE10', 'VIP'] }), ok({}));
		expect(out.map((i) => i.json)).toEqual([{ value: 'SAVE10' }, { value: 'VIP' }]);
	});

	it('multipartFile sends the binary file and the body fields as form data', async () => {
		const { ctx } = context({ binaryPropertyName: 'doc' });
		const helpers = ctx.helpers as unknown as Record<string, unknown>;
		helpers.assertBinaryData = vi.fn(() => ({ fileName: 'guide.zip', mimeType: 'application/zip', data: '' }));
		helpers.getBinaryDataBuffer = vi.fn(async () => Buffer.from('PK-bytes'));
		const out = await multipartFile('file').call(ctx, {
			url: '/files/upload',
			method: 'POST',
			body: { name: 'guide', driver: 'local' },
		});
		expect(helpers.assertBinaryData).toHaveBeenCalledWith('doc');
		const contentType = String((out.headers as IDataObject)['Content-Type']);
		expect(contentType).toMatch(/^multipart\/form-data; boundary=/);
		const text = (out.body as Buffer).toString();
		expect(text).toContain('name="name"\r\n\r\nguide\r\n');
		expect(text).toContain('name="driver"\r\n\r\nlocal\r\n');
		expect(text).toContain('name="file"; filename="guide.zip"\r\nContent-Type: application/zip\r\n\r\nPK-bytes');
		expect(text.trimEnd().endsWith('--')).toBe(true);
	});

	it('splitList returns one item per entry of a bare list, and wraps a bare true', async () => {
		const { ctx } = context({});
		const list = [{ json: [{ id: 1 }, 7] as unknown as IDataObject }];
		expect((await splitList.call(ctx, list)).map((i) => i.json)).toEqual([{ id: 1 }, { value: 7 }]);
		const yes = [{ json: true as unknown as IDataObject }];
		expect((await splitList.call(ctx, yes))[0].json).toEqual({ success: true });
		const record = items({ id: 3 });
		expect(await splitList.call(ctx, record)).toBe(record);
	});

	it('simplify keeps the listed fields for Output > Simplified', async () => {
		const { ctx } = context({ output: 'simplified' });
		const input = items({ id: 1, email: 'a@example.com', noise: true });
		expect((await simplify(['id', 'email']).call(ctx, input, ok({})))[0].json).toEqual({
			id: 1,
			email: 'a@example.com',
		});
	});

	it('simplify keeps everything for Output > Raw', async () => {
		const { ctx } = context({ output: 'raw' });
		const input = items({ id: 1, noise: true });
		expect((await simplify(['id']).call(ctx, input, ok({})))[0].json).toHaveProperty('noise');
	});

	it('simplify keeps the ID and the chosen fields for Output > Selected Fields', async () => {
		const { ctx } = context({ output: 'selected', fields: ['post_title'] });
		const input = items({ ID: 7, post_title: 'Shirt', post_content: 'long' });
		expect((await simplify(['ID'], 'ID').call(ctx, input, ok({})))[0].json).toEqual({
			ID: 7,
			post_title: 'Shirt',
		});
	});

	it('outputFields offers Raw, Selected Fields and Simplified, with sorted field labels', () => {
		const [output, fields] = outputFields(
			{ resource: ['order'] },
			['id', 'status'],
			['id', 'total_amount', 'invoice_no'],
		);
		expect(output.default).toBe('simplified');
		expect(output.options?.map((o) => (o as { value: string }).value)).toEqual([
			'raw',
			'selected',
			'simplified',
		]);
		expect(fields.displayOptions?.show).toEqual({ resource: ['order'], output: ['selected'] });
		expect(fields.options).toEqual([
			{ name: 'Invoice No', value: 'invoice_no' },
			{ name: 'Total Amount', value: 'total_amount' },
		]);
	});

	it('markDeleted returns deleted: true', async () => {
		const { ctx } = context({});
		expect((await markDeleted.call(ctx, [], ok({})))[0].json).toEqual({ deleted: true });
	});
});

describe('preSend helpers', () => {
	it('addToBody merges fixed values', async () => {
		const { ctx } = context({});
		const out = await addToBody({ force_update: true }).call(ctx, { url: '/x', body: { a: 1 } });
		expect(out.body).toEqual({ a: 1, force_update: true });
	});

	it('keepCurrentValue reads the title when it is missing', async () => {
		const { ctx, request } = context({ tagId: rl('id', '4') }, [
			{ statusCode: 200, body: { tag: { id: 4, title: 'VIP' } } },
		]);
		const out = await keepCurrentValue('/tags/{tagId}', 'tag', '', 'title').call(ctx, {
			url: '/tags/4',
			body: { description: 'x' },
		});
		expect(out.body).toEqual({ description: 'x', title: 'VIP' });
		expect(request).toHaveBeenCalledOnce();
	});

	it('keepCurrentValue does nothing when the title is set', async () => {
		const { ctx, request } = context({ tagId: rl('id', '4') });
		const options: IHttpRequestOptions = { url: '/tags/4', body: { title: 'New' } };
		expect(await keepCurrentValue('/tags/{tagId}', 'tag', '', 'title').call(ctx, options)).toBe(
			options,
		);
		expect(request).not.toHaveBeenCalled();
	});
});

describe('paginateAll', () => {
	it('reads every page once and stops on a short page', async () => {
		const pageSizes = [100, 100, 7];
		const makeRoutingRequest = vi.fn(async (request: DeclarativeRestApiSettings.ResultOptions) => {
			const page = Number((request.options.qs as IDataObject).page);
			return Array.from({ length: pageSizes[page - 1] ?? 0 }, (_, i) => ({
				json: { id: (page - 1) * 100 + i + 1 },
			}));
		});
		const partial: Partial<IExecutePaginationFunctions> = {
			makeRoutingRequest:
				makeRoutingRequest as unknown as IExecutePaginationFunctions['makeRoutingRequest'],
			getNodeParameter: ((name: string) =>
				name === 'returnAll' ? true : 50) as unknown as IExecutePaginationFunctions['getNodeParameter'],
		};
		const out = await paginateAll.call(
			partial as IExecutePaginationFunctions,
			{
				options: { url: '/orders', qs: { search: 'x' } },
				paginate: true,
				maxResults: '',
			} as unknown as DeclarativeRestApiSettings.ResultOptions,
		);
		expect(out).toHaveLength(207);
		expect(new Set(out.map((item) => item.json.id)).size).toBe(207);
		expect(makeRoutingRequest).toHaveBeenCalledTimes(3);
		expect(makeRoutingRequest.mock.calls[2][0].options.qs).toEqual({
			search: 'x',
			page: 3,
			per_page: 100,
		});
	});
});

describe('paginateAll with a Limit', () => {
	function context(limit: number, total: number) {
		const makeRoutingRequest = vi.fn(async (request: DeclarativeRestApiSettings.ResultOptions) => {
			const qs = request.options.qs as IDataObject;
			const page = Number(qs.page);
			const size = Number(qs.per_page);
			const start = (page - 1) * size;
			const count = Math.max(0, Math.min(size, total - start));
			return Array.from({ length: count }, (_, i) => ({ json: { id: start + i + 1 } }));
		});
		const partial: Partial<IExecutePaginationFunctions> = {
			makeRoutingRequest:
				makeRoutingRequest as unknown as IExecutePaginationFunctions['makeRoutingRequest'],
			getNodeParameter: ((name: string) =>
				name === 'returnAll' ? false : limit) as unknown as IExecutePaginationFunctions['getNodeParameter'],
		};
		return { ctx: partial as IExecutePaginationFunctions, makeRoutingRequest };
	}
	const request = {
		options: { url: '/reviews', qs: {} },
		paginate: true,
		maxResults: '',
	} as unknown as DeclarativeRestApiSettings.ResultOptions;

	it('never asks for more than 100 per page, so it stays under the 150 review cap', async () => {
		const { ctx, makeRoutingRequest } = context(151, 500);
		const out = await paginateAll.call(ctx, request);
		expect(out).toHaveLength(151);
		expect(makeRoutingRequest).toHaveBeenCalledTimes(2);
		for (const call of makeRoutingRequest.mock.calls) {
			expect((call[0].options.qs as IDataObject).per_page).toBe(100);
		}
	});

	it('uses one request of exactly Limit for a small Limit', async () => {
		const { ctx, makeRoutingRequest } = context(5, 500);
		const out = await paginateAll.call(ctx, request);
		expect(out).toHaveLength(5);
		expect(makeRoutingRequest).toHaveBeenCalledTimes(1);
		expect(makeRoutingRequest.mock.calls[0][0].options.qs).toEqual({ page: 1, per_page: 5 });
	});

	it('stops early when the store has fewer records than Limit', async () => {
		const { ctx, makeRoutingRequest } = context(400, 120);
		const out = await paginateAll.call(ctx, request);
		expect(out).toHaveLength(120);
		expect(makeRoutingRequest).toHaveBeenCalledTimes(2);
	});
});

describe('fillFromRecord', () => {
	const fill = fillFromRecord(
		'order',
		'/subscriptions/{subscriptionId}',
		'subscription',
		'parent_order_id',
	);

	it("fills the token from the other record's field", async () => {
		const { ctx, request } = context({ subscriptionId: rl('id', '15') }, [
			{ statusCode: 200, body: { subscription: { id: 15, parent_order_id: 42 } } },
		]);
		const out = await fill.call(ctx, {
			url: '/orders/{order}/subscriptions/{subscriptionId}/pause',
			method: 'PUT',
		});
		expect(out.url).toBe('/orders/42/subscriptions/{subscriptionId}/pause');
		expect(request.mock.calls[0][1]).toMatchObject({ method: 'GET', url: '/subscriptions/15' });
	});

	it('leaves URLs without the token alone', async () => {
		const { ctx, request } = context({});
		const options: IHttpRequestOptions = { url: '/subscriptions/15', method: 'GET' };
		expect(await fill.call(ctx, options)).toBe(options);
		expect(request).not.toHaveBeenCalled();
	});

	it('says so when the record has no value for the field', async () => {
		const { ctx } = context({ subscriptionId: rl('id', '15') }, [
			{ statusCode: 200, body: { subscription: { id: 15 } } },
		]);
		await expect(
			fill.call(ctx, { url: '/orders/{order}/subscriptions/{subscriptionId}', method: 'PUT' }),
		).rejects.toThrow(/without 'parent_order_id'/);
	});
});

describe('keepCurrentValue with several fields', () => {
	it('reads once and fills only what is missing', async () => {
		const { ctx, request } = context({ customerId: rl('id', '12') }, [
			{
				statusCode: 200,
				body: { customer: { email: 'old@example.com', first_name: 'Sarah', last_name: 'J' } },
			},
		]);
		const out = await keepCurrentValue('/customers/{customerId}', 'customer', '', [
			'email',
			'first_name',
			'last_name',
		]).call(ctx, { url: '/customers/12', body: { first_name: 'Nathan', city: 'Berlin' } });
		expect(out.body).toEqual({
			first_name: 'Nathan',
			city: 'Berlin',
			email: 'old@example.com',
			last_name: 'J',
		});
		expect(request).toHaveBeenCalledOnce();
	});
});
