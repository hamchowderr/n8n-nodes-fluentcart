import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { pathSegment } from '../../shared/connection';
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

interface OrderItemInput {
	variantId?: string | number;
	quantity?: number;
	unitPrice?: number;
}

/**
 * preSend for Create. FluentCart's admin order flow is two documented calls:
 * `POST /orders/price` prices the lines (it fills in each variant's product,
 * its price, coupons and the manual discount) and returns a `quote_revision`;
 * `POST /orders` then saves the order and rejects it if the quote changed.
 * Each line needs its own `id` (any number unique in the order) so coupons can
 * be matched to lines. Verified on FluentCart 2.3.4, 2026-12-05.
 */
export async function priceNewOrder(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const itemIndex = this.getItemIndex();
	const customerId = Number(this.getNodeParameter('customerId', undefined, { extractValue: true }));
	const lines = (this.getNodeParameter('items.item', []) as OrderItemInput[]) ?? [];
	if (lines.length === 0) {
		throw new NodeOperationError(this.getNode(), `Add at least one item [item ${itemIndex}]`, {
			description: "Add a product variant and quantity under 'Items'.",
			itemIndex,
		});
	}
	const orderItems = lines.map((line, index) => {
		const objectId = Number(line.variantId);
		if (!Number.isInteger(objectId) || objectId < 1) {
			throw new NodeOperationError(
				this.getNode(),
				`'${String(line.variantId ?? '')}' isn't a valid variant ID [item ${itemIndex}]`,
				{ description: 'Choose a variant from the list or enter its numeric ID.', itemIndex },
			);
		}
		const row: IDataObject = { id: index + 1, object_id: objectId, quantity: line.quantity ?? 1 };
		if (line.unitPrice) {
			row.unit_price = line.unitPrice;
			row.has_custom_price = true;
		}
		return row;
	});

	const extra = (this.getNodeParameter('createFields', {}) as IDataObject) ?? {};
	const pricing: IDataObject = { customer_id: customerId, order_items: orderItems };
	const coupon = String(extra.couponCode ?? '').trim();
	if (coupon) pricing.applied_coupon = { [coupon]: {} };
	if (extra.discount) {
		pricing.discount = {
			type: 'fixed',
			value: extra.discount,
			label: String(extra.discountLabel || 'Discount'),
			action: 'apply',
		};
	}

	const quote = (await fluentApiRequest.call(this, 'POST', '/orders/price', {}, pricing, {
		itemIndex,
		expectKey: 'quote_revision',
	})) as IDataObject;
	const body: IDataObject = {
		...pricing,
		quote_revision: quote.quote_revision,
		total_amount: quote.total_amount,
	};
	if (coupon) body.applied_coupon = quote.applied_coupons;
	return { ...requestOptions, body };
}

/** postReceive for Create: FluentCart answers with `order_id`; return the saved order. */
export async function fetchCreatedOrder(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	const orderId = items[0]?.json?.order_id;
	if (orderId === undefined || orderId === null) return items;
	const response = await fluentApiRequest.call(
		this,
		'GET',
		`/orders/${pathSegment(orderId)}`,
		{},
		undefined,
		{ itemIndex: this.getItemIndex() },
	);
	const order = getPath(response, 'order');
	return order && typeof order === 'object' ? [{ json: order as IDataObject }] : items;
}
