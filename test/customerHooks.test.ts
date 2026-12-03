import type { IDataObject, IExecuteSingleFunctions, INode } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { describe, expect, it } from 'vitest';
import { addCustomerId, buildFullName } from '../nodes/Fluentcart/resources/customer/hooks';

const node: INode = {
	id: 'node-1',
	name: 'FluentCart',
	type: 'n8n-nodes-fluentcart.fluentcart',
	typeVersion: 1,
	position: [0, 0],
	parameters: {},
};

function context() {
	const parameters: IDataObject = { customerId: { __rl: true, mode: 'id', value: '7' } };
	const partial: Partial<IExecuteSingleFunctions> = {
		getNode: () => node,
		getItemIndex: () => 0,
		getNodeParameter: ((name: string, _fallback?: unknown, options?: IDataObject) => {
			const value = parameters[name] as IDataObject;
			return options?.extractValue ? value.value : value;
		}) as IExecuteSingleFunctions['getNodeParameter'],
	};
	return partial as IExecuteSingleFunctions;
}

describe('buildFullName', () => {
	it('keeps a full name that is set', async () => {
		const options = { url: '/customers/7', body: { full_name: 'Mary Ann Smith', first_name: 'X' } };
		expect(await buildFullName.call(context(), options)).toBe(options);
	});

	it('joins the first and last name', async () => {
		const out = await buildFullName.call(context(), {
			url: '/customers/7',
			body: { email: 'a@example.com', first_name: 'Nathan', last_name: 'Smith' },
		});
		expect(out.body).toMatchObject({ full_name: 'Nathan Smith' });
	});

	it('uses a first name alone', async () => {
		const out = await buildFullName.call(context(), {
			url: '/customers/7',
			body: { first_name: 'Nathan', last_name: '' },
		});
		expect(out.body).toMatchObject({ full_name: 'Nathan' });
	});

	it('says so when there is no name at all', async () => {
		await expect(
			buildFullName.call(context(), { url: '/customers/7', body: { email: 'a@example.com' } }),
		).rejects.toThrow(NodeOperationError);
	});
});

describe('addCustomerId', () => {
	it('adds the customer ID to the body', async () => {
		const out = await addCustomerId.call(context(), {
			url: '/customers/7',
			body: { email: 'a@example.com' },
		});
		expect(out.body).toEqual({ email: 'a@example.com', id: 7 });
	});
});
