import type {
	IExecuteSingleFunctions,
	IN8nHttpFullResponse,
	INodeExecutionData,
} from 'n8n-workflow';

/** postReceive: turns the label PDF into a binary item named after the shipment. */
export async function labelToBinary(
	this: IExecuteSingleFunctions,
	_items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	const disposition = String(response.headers?.['content-disposition'] ?? '');
	const match = /filename="?([^";]+)"?/.exec(disposition);
	const shipmentId = String(this.getNodeParameter('shipmentId', ''));
	const fileName = match?.[1] ?? `shipment-${shipmentId}-label.pdf`;
	const body = response.body as unknown;
	const buffer = Buffer.isBuffer(body)
		? body
		: Buffer.from(body instanceof ArrayBuffer ? new Uint8Array(body) : String(body ?? ''));
	const binary = await this.helpers.prepareBinaryData(buffer, fileName, 'application/pdf');
	return [{ json: { shipmentId, fileName }, binary: { data: binary } }];
}
