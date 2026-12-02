import type { IDataObject, INode, IPollFunctions } from 'n8n-workflow';
import { describe, expect, it, vi } from 'vitest';
import { EVENTS, FluentcartTrigger } from '../nodes/FluentcartTrigger/FluentcartTrigger.node';

const node: INode = {
	id: 'node-1',
	name: 'FluentCart Trigger',
	type: 'n8n-nodes-fluentcart.fluentcartTrigger',
	typeVersion: 1,
	position: [0, 0],
	parameters: {},
};

const wrap = (event: string, data: IDataObject[]): IDataObject => {
	const [outer, inner] = EVENTS[event].dataPath.split('.');
	return { [outer]: { [inner]: data } };
};

function poller(
	mode: 'manual' | 'trigger',
	staticData: IDataObject,
	pages: IDataObject[][],
	event = 'newOrder',
) {
	const request = vi.fn();
	for (const data of pages) {
		request.mockResolvedValueOnce({ statusCode: 200, body: wrap(event, data) });
	}
	const partial: Partial<IPollFunctions> = {
		getNode: () => node,
		getMode: () => mode,
		getNodeParameter: (() => event) as unknown as IPollFunctions['getNodeParameter'],
		getWorkflowStaticData: () => staticData,
		helpers: {
			httpRequestWithAuthentication: request,
			returnJsonArray: (data: IDataObject[]) => data.map((json) => ({ json })),
		} as unknown as IPollFunctions['helpers'],
	};
	return { ctx: partial as IPollFunctions, request };
}

const trigger = new FluentcartTrigger();

describe('FluentCart Trigger', () => {
	it('is not usable as a tool', () => {
		expect(trigger.description.usableAsTool).toBeUndefined();
		expect(trigger.description.polling).toBe(true);
	});

	it('only sets the cursor on the first poll', async () => {
		const state: IDataObject = {};
		const { ctx, request } = poller('trigger', state, [[{ id: 50 }]]);
		expect(await trigger.poll.call(ctx)).toBeNull();
		expect(state.newOrderLastId).toBe(50);
		expect(request.mock.calls[0][1]).toMatchObject({
			url: '/orders',
			qs: { sort_by: 'id', sort_type: 'desc', page: 1, per_page: 1 },
		});
	});

	it('returns the newest record in a manual test without moving the cursor', async () => {
		const state: IDataObject = { newOrderLastId: 10 };
		const { ctx } = poller('manual', state, [[{ id: 50 }]]);
		const out = await trigger.poll.call(ctx);
		expect(out?.[0]).toHaveLength(1);
		expect(state.newOrderLastId).toBe(10);
	});

	it('emits only new records, oldest first, and moves the cursor', async () => {
		const state: IDataObject = { newOrderLastId: 48 };
		const { ctx, request } = poller('trigger', state, [
			[{ id: 51 }, { id: 50 }, { id: 49 }, { id: 48 }],
		]);
		const out = await trigger.poll.call(ctx);
		expect(out?.[0].map((item) => item.json.id)).toEqual([49, 50, 51]);
		expect(state.newOrderLastId).toBe(51);
		expect(request).toHaveBeenCalledOnce();
	});

	it('returns null when nothing is new', async () => {
		const state: IDataObject = { newOrderLastId: 51 };
		const { ctx } = poller('trigger', state, [[{ id: 51 }]]);
		expect(await trigger.poll.call(ctx)).toBeNull();
	});

	it('counts the first record of an empty store as new', async () => {
		const state: IDataObject = {};
		const first = poller('trigger', state, [[]]);
		await trigger.poll.call(first.ctx);
		const second = poller('trigger', state, [[{ id: 1 }]]);
		expect((await trigger.poll.call(second.ctx))?.[0]).toHaveLength(1);
	});

	it('reads subscriptions from data.data', async () => {
		const state: IDataObject = { newSubscriptionLastId: 4 };
		const { ctx, request } = poller('trigger', state, [[{ id: 5 }]], 'newSubscription');
		const out = await trigger.poll.call(ctx);
		expect(out?.[0].map((item) => item.json.id)).toEqual([5]);
		expect(request.mock.calls[0][1]).toMatchObject({ url: '/subscriptions' });
	});

	it('says FluentCart Pro is needed when license routes are missing', async () => {
		const request = vi.fn().mockResolvedValue({
			statusCode: 404,
			body: { code: 'rest_no_route', message: 'No route' },
		});
		const partial: Partial<IPollFunctions> = {
			getNode: () => node,
			getMode: () => 'trigger',
			getNodeParameter: (() => 'newLicense') as unknown as IPollFunctions['getNodeParameter'],
			getWorkflowStaticData: () => ({}),
			helpers: { httpRequestWithAuthentication: request } as unknown as IPollFunctions['helpers'],
		};
		await expect(trigger.poll.call(partial as IPollFunctions)).rejects.toThrow(/FluentCart Pro/);
	});
});
