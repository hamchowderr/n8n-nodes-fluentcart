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
 * Condition amounts FluentCart stores in cents but takes in store currency.
 * `max_purchase_amount` is stored as sent (verified on 2.3.3, 2026-12-03).
 */
const CONDITION_CENTS = ['min_purchase_amount', 'max_discount_amount'];

/**
 * Turns a stored coupon value into what the create/update endpoints accept.
 * Fixed amounts are stored in cents and sent in store currency. Older
 * versions spell the percentage type `percent`; 2.3.3 stores `percentage`.
 */
export function toRequestValue(key: string, coupon: IDataObject): unknown {
	const value = coupon[key];
	if (key === 'type' && value === 'percent') return 'percentage';
	if (key === 'amount' && (coupon.type === 'fixed' || coupon.type === 'fixed_amount')) {
		return Number(value) / 100;
	}
	return value;
}

/** Turns stored coupon conditions into what the update endpoint accepts. */
export function toRequestConditions(conditions: unknown): IDataObject {
	if (!conditions || typeof conditions !== 'object' || Array.isArray(conditions)) return {};
	const out: IDataObject = {};
	for (const [key, value] of Object.entries(conditions as IDataObject)) {
		if (value === null || value === undefined) continue;
		out[key] = CONDITION_CENTS.includes(key) ? Number(value) / 100 : value;
	}
	return out;
}

/**
 * preSend for Update: reads the coupon and sends the required fields the
 * user didn't set, so the update only changes what the user chose.
 * FluentCart replaces the whole `conditions` object on update and resets
 * every condition it doesn't get, so the stored conditions are sent too,
 * with the user's changes on top.
 */
export async function keepCouponRequiredFields(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const body = { ...((requestOptions.body as IDataObject) ?? {}) };
	const missing = COUPON_REQUIRED.filter((key) => body[key] === undefined || body[key] === '');
	const { url } = await resolvePath.call(this, '/coupons/{couponId}');
	const response = await fluentApiRequest.call(this, 'GET', url, {}, undefined, {
		itemIndex: this.getItemIndex(),
	});
	const coupon = (getPath(response, 'coupon') as IDataObject | undefined) ?? {};
	for (const key of missing) {
		const value = toRequestValue(key, coupon);
		if (value !== undefined && value !== null) body[key] = value;
	}
	body.conditions = {
		...toRequestConditions(coupon.conditions),
		...((body.conditions as IDataObject | undefined) ?? {}),
	};
	return { ...requestOptions, body };
}
