import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { resolvePath } from '../../shared/routing';
import { fluentApiRequest, getPath } from '../../shared/transport';

/** The fields FluentCart requires on every address update, plus the optional ones it keeps. */
const ADDRESS_FIELDS = [
	'type',
	'name',
	'email',
	'address_1',
	'address_2',
	'city',
	'state',
	'postcode',
	'country',
	'phone',
	'label',
	'company_name',
];

/** Reads one address of the customer. FluentCart has no route for a single address. */
export async function readAddress(this: IExecuteSingleFunctions): Promise<IDataObject> {
	const itemIndex = this.getItemIndex();
	const addressId = Number(this.getNodeParameter('addressId'));
	const { url } = await resolvePath.call(this, '/customers/{customerId}/address');
	const response = await fluentApiRequest.call(this, 'GET', url, {}, undefined, { itemIndex });
	const addresses = (getPath(response, 'addresses') as IDataObject[] | undefined) ?? [];
	const address = addresses.find((entry) => Number(entry.id) === addressId);
	if (!address) {
		throw new NodeOperationError(
			this.getNode(),
			`The customer has no address with ID ${addressId} [item ${itemIndex}]`,
			{ description: 'Choose the address from the list for this customer.', itemIndex },
		);
	}
	return address;
}

/**
 * preSend for Update. FluentCart requires name, email, address line 1, city
 * and country on every update, and clears the type when it isn't sent
 * (verified on 2.3.4, 2026-12-05). The stored address is read and the user's
 * changes are laid over it.
 */
export async function mergeAddress(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const address = await readAddress.call(this);
	const current: IDataObject = {};
	for (const field of ADDRESS_FIELDS) {
		const value = field === 'company_name' ? address.company_name : address[field];
		if (value !== undefined && value !== null) current[field] = value;
	}
	const changes = (requestOptions.body as IDataObject) ?? {};
	return {
		...requestOptions,
		body: { ...current, ...changes, id: Number(address.id) },
	};
}

/** preSend for Set Primary: FluentCart needs the address's type with its ID. */
export async function primaryAddressBody(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const address = await readAddress.call(this);
	return {
		...requestOptions,
		body: { addressId: Number(address.id), type: address.type },
	};
}

/** postReceive for Set Primary: FluentCart answers with a message; return the address. */
export async function returnAddress(this: IExecuteSingleFunctions): Promise<INodeExecutionData[]> {
	return [{ json: await readAddress.call(this) }];
}
