import type { IDataObject, IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';
import { resolvePath } from '../../shared/routing';
import { fluentApiRequest, getPath } from '../../shared/transport';

/** Fields FluentCart requires on every coupon update. */
export const COUPON_REQUIRED = [
	'title',
	'code',
	'type',
	'amount',
	'status',
	'stackable',
	'show_on_checkout',
] as const;

/**
 * Turns a stored coupon value into what the create/update endpoints accept.
 * Responses spell the percentage type `percent` and hold fixed amounts in
 * cents; requests take `percentage` and the amount in store currency.
 */
export function toRequestValue(key: string, coupon: IDataObject): unknown {
	const value = coupon[key];
	if (key === 'type' && value === 'percent') return 'percentage';
	if (key === 'amount' && (coupon.type === 'fixed' || coupon.type === 'fixed_amount')) {
		return Number(value) / 100;
	}
	return value;
}

/**
 * preSend for Update: reads the coupon and sends the required fields the
 * user didn't set, so the update only changes what the user chose.
 */
export async function keepCouponRequiredFields(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const body = { ...((requestOptions.body as IDataObject) ?? {}) };
	const missing = COUPON_REQUIRED.filter((key) => body[key] === undefined || body[key] === '');
	if (missing.length === 0) return requestOptions;
	const { url } = await resolvePath.call(this, '/coupons/{couponId}');
	const response = await fluentApiRequest.call(this, 'GET', url, {}, undefined, {
		itemIndex: this.getItemIndex(),
	});
	const coupon = (getPath(response, 'coupon') as IDataObject | undefined) ?? {};
	for (const key of missing) {
		const value = toRequestValue(key, coupon);
		if (value !== undefined && value !== null) body[key] = value;
	}
	return { ...requestOptions, body };
}
