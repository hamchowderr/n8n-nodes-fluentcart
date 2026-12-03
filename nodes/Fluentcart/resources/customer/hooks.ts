import type { IDataObject, IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { resolveIdParameter } from '../../shared/routing';

/**
 * preSend for Update: FluentCart requires `full_name` and builds
 * the first and last name from it, ignoring `first_name` and `last_name`
 * (verified on 2.3.3, 2026-12-03). When 'Full Name' is empty it is joined
 * from 'First Name' and 'Last Name'.
 */
export async function buildFullName(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const body = { ...((requestOptions.body as IDataObject) ?? {}) };
	if (typeof body.full_name === 'string' && body.full_name.trim() !== '') return requestOptions;
	const fullName = [body.first_name, body.last_name]
		.filter((part) => typeof part === 'string' && part.trim() !== '')
		.join(' ')
		.trim();
	if (!fullName) {
		const itemIndex = this.getItemIndex();
		throw new NodeOperationError(this.getNode(), `The customer has no name [item ${itemIndex}]`, {
			description: "FluentCart needs a name. Enter a 'Full Name', or a 'First Name' and 'Last Name'.",
			itemIndex,
		});
	}
	return { ...requestOptions, body: { ...body, full_name: fullName } };
}

/**
 * preSend for Update: FluentCart only skips its own record in the "email
 * already exists" check when the body carries the customer `id` (verified on
 * 2.3.3, 2026-12-03). Without it every update that keeps the email fails.
 */
export async function addCustomerId(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const id = await resolveIdParameter.call(this, 'customerId');
	const body = { ...((requestOptions.body as IDataObject) ?? {}) };
	return { ...requestOptions, body: { ...body, id: Number(id) } };
}
