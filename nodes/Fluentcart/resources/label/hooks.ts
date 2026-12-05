import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
} from 'n8n-workflow';
import { resolveIdParameter } from '../../shared/routing';

/** FluentCart model names for `bind_to_type`, by the node's record type. */
const MODELS: Record<string, string> = { order: 'Order', customer: 'Customer' };

function recordParameter(recordType: string): string {
	return recordType === 'customer' ? 'customerId' : 'orderId';
}

/**
 * preSend for Set and Create: FluentCart names the record by its model
 * (`bind_to_type`: `Order`, `Customer`) and ID (`bind_to_id`).
 */
export async function bindToRecord(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const recordType = this.getNodeParameter('recordType', 'none') as string;
	if (!MODELS[recordType]) return requestOptions;
	const id = await resolveIdParameter.call(this, recordParameter(recordType));
	return {
		...requestOptions,
		body: {
			...((requestOptions.body as IDataObject) ?? {}),
			bind_to_type: MODELS[recordType],
			bind_to_id: Number(id),
		},
	};
}

/** postReceive for Set: FluentCart answers with a message only. */
export async function describeSelection(
	this: IExecuteSingleFunctions,
): Promise<INodeExecutionData[]> {
	const recordType = this.getNodeParameter('recordType') as string;
	const id = await resolveIdParameter.call(this, recordParameter(recordType));
	const labels = (this.getNodeParameter('labelIds', []) as Array<string | number>).map(Number);
	return [{ json: { record_type: recordType, record_id: Number(id), label_ids: labels } }];
}
