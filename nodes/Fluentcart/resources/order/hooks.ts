import type { IDataObject, IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { resolvePath } from '../../shared/routing';
import { fluentApiRequest, getPath } from '../../shared/transport';

const PAID_STATUSES = ['succeeded', 'paid'];
const CHARGE_TYPES = ['charge', 'payment'];

/**
 * preSend for Refund: FluentCart refunds one transaction. When 'Transaction ID'
 * is left empty, the order's latest paid payment transaction is used.
 * Live stores (2.3.3, verified 2026-12-03) mark a paid charge `succeeded` /
 * `charge`; `paid` / `payment` are kept for older versions.
 */
export async function chooseRefundTransaction(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const body = { ...((requestOptions.body as IDataObject) ?? {}) };
	const refundInfo = { ...((body.refund_info as IDataObject) ?? {}) };
	if (refundInfo.transaction_id) return requestOptions;

	const itemIndex = this.getItemIndex();
	const { url } = await resolvePath.call(this, '/orders/{orderId}');
	const response = await fluentApiRequest.call(this, 'GET', url, {}, undefined, { itemIndex });
	const transactions = (getPath(response, 'order.transactions') as IDataObject[] | undefined) ?? [];
	const payment = transactions
		.filter(
			(t) =>
				PAID_STATUSES.includes(String(t.status)) &&
				CHARGE_TYPES.includes(String(t.transaction_type ?? 'charge')),
		)
		.sort((a, b) => Number(b.id) - Number(a.id))[0];
	if (!payment) {
		throw new NodeOperationError(
			this.getNode(),
			`The order has no paid transaction to refund [item ${itemIndex}]`,
			{
				description: "Check the order in FluentCart, or enter the 'Transaction ID' to refund.",
				itemIndex,
			},
		);
	}
	refundInfo.transaction_id = Number(payment.id);
	return { ...requestOptions, body: { ...body, refund_info: refundInfo } };
}

/** preSend for Refund: FluentCart reads `cancelSubscription` as the string "true". */
export async function cancelSubscriptionFlag(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const body = { ...((requestOptions.body as IDataObject) ?? {}) };
	const refundInfo = { ...((body.refund_info as IDataObject) ?? {}) };
	if (refundInfo.cancelSubscription === true) {
		refundInfo.cancelSubscription = 'true';
	} else {
		delete refundInfo.cancelSubscription;
	}
	return { ...requestOptions, body: { ...body, refund_info: refundInfo } };
}
