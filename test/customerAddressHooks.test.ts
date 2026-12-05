import type { IDataObject, IExecuteSingleFunctions, INode } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { describe, expect, it, vi } from 'vitest';
import {
	mergeAddress,
	primaryAddressBody,
	returnAddress,
} from '../nodes/Fluentcart/resources/customerAddress/hooks';

const node: INode = {
	id: 'node-1',
	name: 'FluentCart',
	type: 'n8n-nodes-fluentcart.fluentcart',
	typeVersion: 1,
	position: [0, 0],
	parameters: {},
};

const stored = {
	id: 7,
	customer_id: '5',
	type: 'billing',
	name: 'Carl Office',
	email: 'carl@example.com',
	address_1: '9 Work Rd',
	address_2: '',
	city: 'Testville',
	state: 'CA',
	postcode: '90002',
	country: 'US',
	phone: null,
	label: 'Office',
	company_name: '',
	is_primary: '0',
};

function context(addressId: unknown) {
	const request = vi
		.fn()
		.mockResolvedValue({ statusCode: 200, headers: {}, body: { addresses: [stored] } });
	const parameters: IDataObject = {
		customerId: { __rl: true, mode: 'id', value: '5' },
		addressId: addressId as IDataObject,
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

describe('mergeAddress', () => {
	it('lays the changes over the stored address and keeps its type', async () => {
		const { ctx, request } = context('7');
		const out = await mergeAddress.call(ctx, {
			url: '/customers/5/address',
			body: { address_1: '10 Work Rd' },
		});
		expect(request.mock.calls[0][1]).toMatchObject({ method: 'GET', url: '/customers/5/address' });
		expect(out.body).toEqual({
			id: 7,
			type: 'billing',
			name: 'Carl Office',
			email: 'carl@example.com',
			address_1: '10 Work Rd',
			address_2: '',
			city: 'Testville',
			state: 'CA',
			postcode: '90002',
			country: 'US',
			label: 'Office',
			company_name: '',
		});
	});

	it('says so when the customer has no such address', async () => {
		const { ctx } = context('99');
		await expect(mergeAddress.call(ctx, { url: '/x', body: {} })).rejects.toBeInstanceOf(
			NodeOperationError,
		);
	});
});

describe('primaryAddressBody', () => {
	it('sends the ID with the address type', async () => {
		const { ctx } = context('7');
		const out = await primaryAddressBody.call(ctx, { url: '/x' });
		expect(out.body).toEqual({ addressId: 7, type: 'billing' });
	});
});

describe('returnAddress', () => {
	it('returns the address', async () => {
		const { ctx } = context(7);
		expect(await returnAddress.call(ctx)).toEqual([{ json: stored }]);
	});
});
